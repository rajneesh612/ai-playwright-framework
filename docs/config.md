    # Config Module

    ## Purpose

    Provide a single source of truth for runtime settings, paths, and environment toggles.

    ## Files

    - `config/env.js`: reads and normalizes environment variables.
    - `config/framework.config.js`: assembles full framework configuration object.
    - `config/index.js`: public config exports.

    ## Responsibilities

    - Normalize primitive env values (boolean/number/string).
    - Resolve canonical project paths.
    - Define AI, logging, and artifact retention settings.

    ## Key Environment Variables

    - `FRAMEWORK_ENV` (default: `local`)
    - `LOG_LEVEL` (default: `info`)
    - `AI_PROVIDER` (default: `mock`)
    - `MAX_HEAL_RETRIES` (default: `2`)
    - `RETAIN_ARTIFACTS_DAYS` (default: `14`)
    - `ENABLE_CONSOLE_LOGS` (default: `true`)
    - `ENABLE_FILE_LOGS` (default: `true`)
    - `RUN_ID` (auto-generated if omitted)

    ## Design Notes     

    - Keep configuration immutable after build for deterministic test runs.
    - Avoid reading `process.env` across the codebase; use config object instead.
