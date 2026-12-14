use std::{io, num::NonZeroU64, time::Duration};

use redis::{
    AsyncCommands, RedisResult,
    aio::{ConnectionManager, ConnectionManagerConfig},
};
use tokio::time::timeout;

const REDIS_TIMEOUT: Duration = Duration::from_secs(2);
const INFO_KEY: &str = concat!("alfrailexport:info:", env!("CARGO_PKG_VERSION"));

#[derive(Clone)]
pub(crate) struct Cache {
    redis: ConnectionManager,
    ttl: NonZeroU64,
}

impl Cache {
    pub(crate) async fn connect(redis_url: &str, ttl: NonZeroU64) -> RedisResult<Self> {
        let redis = ConnectionManager::new_with_config(
            redis::Client::open(redis_url)?,
            ConnectionManagerConfig::new()
                .set_connection_timeout(Some(REDIS_TIMEOUT))
                .set_response_timeout(Some(REDIS_TIMEOUT))
                .set_number_of_retries(0),
        )
        .await?;
        Ok(Self { redis, ttl })
    }

    pub(crate) async fn is_healthy(&mut self) -> bool {
        matches!(timeout(REDIS_TIMEOUT, self.redis.ping::<String>()).await, Ok(Ok(reply)) if reply == "PONG")
    }

    pub(crate) async fn read_info(&mut self) -> RedisResult<Option<String>> {
        timeout(REDIS_TIMEOUT, self.redis.get(INFO_KEY))
            .await
            .map_err(|error| io::Error::new(io::ErrorKind::TimedOut, error))?
    }

    pub(crate) async fn store_info(&mut self, value: String) {
        let store = self
            .redis
            .set_ex::<_, _, ()>(INFO_KEY, value, self.ttl.get());
        if !matches!(timeout(REDIS_TIMEOUT, store).await, Ok(Ok(()))) {
            tracing::warn!("Failed to cache app info");
        }
    }
}
