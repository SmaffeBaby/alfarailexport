use std::{env, error::Error, net::SocketAddr, num::NonZeroU64};

pub(crate) struct Config {
    pub(crate) addr: SocketAddr,
    pub(crate) cache_ttl: NonZeroU64,
    pub(crate) redis_url: String,
}

impl Config {
    pub(crate) fn from_env() -> Result<Self, Box<dyn Error>> {
        Ok(Self {
            addr: env_value("API_ADDR", "127.0.0.1:3011")?.parse()?,
            cache_ttl: env_value("CACHE_TTL_SECONDS", "300")?.parse()?,
            redis_url: env_value("REDIS_URL", "redis://127.0.0.1:6380")?,
        })
    }
}

fn env_value(key: &str, default: &str) -> Result<String, env::VarError> {
    match env::var(key) {
        Ok(value) => Ok(value),
        Err(env::VarError::NotPresent) => Ok(default.to_owned()),
        Err(error) => Err(error),
    }
}
