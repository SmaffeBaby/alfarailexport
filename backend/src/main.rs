use std::{
    env,
    error::Error,
    net::SocketAddr,
    num::NonZeroU64,
    time::{Duration, SystemTime, UNIX_EPOCH},
};

use axum::{Json, Router, extract::State, http::StatusCode, routing::get};
use redis::{
    AsyncCommands,
    aio::{ConnectionManager, ConnectionManagerConfig},
};
use serde::{Deserialize, Serialize};
use tokio::{net::TcpListener, signal, time::timeout};

const REDIS_TIMEOUT: Duration = Duration::from_secs(2);
const INFO_KEY: &str = concat!("alfrailexport:info:", env!("CARGO_PKG_VERSION"));

#[derive(Clone)]
struct AppState {
    redis: ConnectionManager,
    cache_ttl: NonZeroU64,
}

#[derive(Deserialize, Serialize)]
struct AppInfo {
    name: String,
    version: String,
    generated_at: u64,
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    tracing_subscriber::fmt::init();

    let addr: SocketAddr = env_value("API_ADDR", "127.0.0.1:3011")?.parse()?;
    let cache_ttl: NonZeroU64 = env_value("CACHE_TTL_SECONDS", "300")?.parse()?;
    let redis_url = env_value("REDIS_URL", "redis://127.0.0.1:6380")?;
    let redis = ConnectionManager::new_with_config(
        redis::Client::open(redis_url)?,
        ConnectionManagerConfig::new()
            .set_connection_timeout(Some(REDIS_TIMEOUT))
            .set_response_timeout(Some(REDIS_TIMEOUT))
            .set_number_of_retries(0),
    )
    .await?;

    let app = Router::new()
        .route("/api/live", get(|| async { StatusCode::NO_CONTENT }))
        .route("/api/health", get(health))
        .route("/api/info", get(info))
        .with_state(AppState { redis, cache_ttl });

    let listener = TcpListener::bind(addr).await?;
    tracing::info!(address = %listener.local_addr()?, "API listening");
    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await?;
    Ok(())
}

fn env_value(key: &str, default: &str) -> Result<String, env::VarError> {
    match env::var(key) {
        Ok(value) => Ok(value),
        Err(env::VarError::NotPresent) => Ok(default.to_owned()),
        Err(error) => Err(error),
    }
}

async fn health(State(mut state): State<AppState>) -> StatusCode {
    match timeout(REDIS_TIMEOUT, state.redis.ping::<String>()).await {
        Ok(Ok(reply)) if reply == "PONG" => StatusCode::NO_CONTENT,
        _ => StatusCode::SERVICE_UNAVAILABLE,
    }
}

async fn info(State(mut state): State<AppState>) -> Result<Json<AppInfo>, StatusCode> {
    let cached = timeout(
        REDIS_TIMEOUT,
        state.redis.get::<_, Option<String>>(INFO_KEY),
    )
    .await;
    if let Ok(Ok(Some(ref value))) = cached
        && let Ok(info) = serde_json::from_str(value)
    {
        return Ok(Json(info));
    }

    let info = AppInfo {
        name: "Alfrail Export".to_owned(),
        version: env!("CARGO_PKG_VERSION").to_owned(),
        generated_at: SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
            .as_secs(),
    };

    if matches!(cached, Ok(Ok(_))) {
        let value = serde_json::to_string(&info).map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
        let store = state
            .redis
            .set_ex::<_, _, ()>(INFO_KEY, value, state.cache_ttl.get());
        if !matches!(timeout(REDIS_TIMEOUT, store).await, Ok(Ok(()))) {
            tracing::warn!("Failed to cache app info");
        }
    }

    Ok(Json(info))
}

async fn shutdown_signal() {
    #[cfg(unix)]
    let terminate = async {
        match signal::unix::signal(signal::unix::SignalKind::terminate()) {
            Ok(mut signal) => {
                signal.recv().await;
            }
            Err(error) => {
                tracing::warn!(%error, "Failed to listen for SIGTERM");
                std::future::pending::<()>().await;
            }
        }
    };
    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        result = signal::ctrl_c() => {
            if let Err(error) = result {
                tracing::warn!(%error, "Failed to listen for Ctrl-C");
            }
        }
        () = terminate => {}
    }
}
