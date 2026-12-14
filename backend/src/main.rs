mod api;
mod cache;
mod config;
mod shutdown;

use std::error::Error;

use tokio::net::TcpListener;

use crate::{cache::Cache, config::Config, shutdown::shutdown_signal};

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    tracing_subscriber::fmt::init();

    let config = Config::from_env()?;
    let cache = Cache::connect(&config.redis_url, config.cache_ttl).await?;
    let app = api::router(cache);

    let listener = TcpListener::bind(config.addr).await?;
    tracing::info!(address = %listener.local_addr()?, "API listening");
    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await?;
    Ok(())
}
