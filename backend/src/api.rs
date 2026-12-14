use std::time::{SystemTime, UNIX_EPOCH};

use axum::{Json, Router, extract::State, http::StatusCode, routing::get};
use serde::{Deserialize, Serialize};

use crate::cache::Cache;

#[derive(Deserialize, Serialize)]
struct AppInfo {
    name: String,
    version: String,
    generated_at: u64,
}

pub(crate) fn router(cache: Cache) -> Router {
    Router::new()
        .route("/api/live", get(|| async { StatusCode::NO_CONTENT }))
        .route("/api/health", get(health))
        .route("/api/info", get(info))
        .with_state(cache)
}

async fn health(State(mut cache): State<Cache>) -> StatusCode {
    if cache.is_healthy().await {
        StatusCode::NO_CONTENT
    } else {
        StatusCode::SERVICE_UNAVAILABLE
    }
}

async fn info(State(mut cache): State<Cache>) -> Result<Json<AppInfo>, StatusCode> {
    let cached = cache.read_info().await;
    if let Ok(Some(ref value)) = cached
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

    if cached.is_ok() {
        let value = serde_json::to_string(&info).map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
        cache.store_info(value).await;
    }

    Ok(Json(info))
}
