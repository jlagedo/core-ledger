# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **Meltano ETL project** for processing Brazilian B3 stock exchange financial instruments data. The project extracts data from B3 CSV files, loads it into PostgreSQL, and transforms it using DBT to create enriched tables for the Core Ledger application.

**Status**: Fully configured and operational with a complete ELT pipeline.

---

## Technology Stack

- **Meltano 4.0.8**: DataOps platform for ELT orchestration
- **Python 3.13**: Runtime environment
- **DBT 1.9.0**: Data transformation (dbt-postgres)
- **PostgreSQL**: Target database (core_ledger_db)
- **Singer**: Data integration framework (tap-csv, target-postgres)

---

## Project Structure

```
tools/etl/
├── meltano.yml                              # Main Meltano configuration (plugins, jobs)
├── .env                                     # Environment variables (DB password)
├── requirements.txt                         # Python dependencies
├── InstrumentsConsolidatedFile_20251226_1.csv  # Raw B3 data (~22MB, ~150k instruments)
├── InstrumentsConsolidatedFile_clean.csv       # Preprocessed data (semicolons cleaned)
├── validate_instruments.py                  # Validation script for loaded data
├── validate_security_types.py               # Validation script for security type mapping
├── extract/
│   ├── .gitkeep
│   └── preprocess_b3_instruments.sh         # Preprocessing script (required before pipeline)
├── load/
│   └── .gitkeep
├── transform/                               # Full DBT project
│   ├── dbt_project.yml                      # DBT configuration (name: b3_etl)
│   ├── profiles.yml                         # Database connection profiles
│   ├── macros/
│   │   └── month_code_to_name.sql           # Month conversion macro
│   └── models/
│       ├── staging/
│       │   ├── _sources.yml                 # Source definitions
│       │   └── stg_b3_instruments.sql       # Staging view
│       └── marts/
│           ├── schema.yml                   # Model tests (6 automated tests)
│           └── b3_instruments_enriched.sql  # Final enriched model (54 columns)
├── analyze/
│   └── .gitkeep
├── notebook/
│   └── .gitkeep
├── orchestrate/
│   └── .gitkeep
├── output/
│   └── .gitignore
├── plugins/                                 # Installed plugin lock files
│   ├── extractors/
│   │   └── tap-csv--meltanolabs.lock
│   ├── loaders/
│   │   └── target-postgres--meltanolabs.lock
│   ├── transformers/
│   │   └── dbt-postgres--dbt-labs.lock
│   └── utilities/
└── .meltano/                                # Meltano internal state (gitignored)
```

---

## Installed Plugins

| Plugin | Type | Variant | Purpose |
|--------|------|---------|---------|
| `tap-csv` | Extractor | meltanolabs | Reads CSV files (semicolon-delimited) |
| `target-postgres` | Loader | meltanolabs | Loads data to PostgreSQL |
| `dbt-postgres` | Transformer | dbt-labs | SQL transformations in PostgreSQL |

---

## Configured Jobs

### b3_instruments_pipeline

The main pipeline job that runs the complete ELT process:

```yaml
jobs:
  - name: b3_instruments_pipeline
    tasks:
      - tap-csv target-postgres    # Extract and Load
      - dbt-postgres:run           # Transform
      - dbt-postgres:test          # Data quality tests
```

---

## Quick Start Commands

### Prerequisites

```bash
cd tools/etl
meltano install                    # Install all plugins
export TARGET_POSTGRES_PASSWORD=postgres  # Set DB password
```

### Run the Pipeline

```bash
# Step 1: Preprocess the raw CSV (required - cleans semicolons in quoted fields)
bash extract/preprocess_b3_instruments.sh

# Step 2: Run the full pipeline
meltano run b3_instruments_pipeline

# Or run individual steps:
meltano run tap-csv target-postgres     # Extract and Load only
meltano run dbt-postgres:run            # Transform only
meltano run dbt-postgres:test           # Run data quality tests
```

### Validation

```bash
# Validate loaded instruments data
python validate_instruments.py

# Validate security type mappings
python validate_security_types.py
```

---

## Database Tables

The pipeline creates the following tables in the `core_ledger_db` database:

| Table | Schema | Description |
|-------|--------|-------------|
| `b3_instruments` | public | Raw loaded data (52 columns) |
| `stg_b3_instruments` | public | Staging view with type casting |
| `b3_instruments_enriched` | public | Final table with derived columns (54 columns) |

### Enriched Table Columns

The `b3_instruments_enriched` table includes:
- All 52 original B3 columns
- `instrument_name`: Derived readable instrument name
- `securityTypeId`: Mapped security type ID for Core Ledger integration

---

## Data Quality Tests

The DBT project includes 6 automated data quality tests (defined in `transform/models/marts/schema.yml`):

1. **unique_TckrSymb**: Ticker symbols must be unique
2. **not_null_TckrSymb**: Ticker symbols cannot be null
3. **not_null_ISIN**: ISIN codes cannot be null
4. **not_null_SgmtNm**: Segment name cannot be null
5. **not_null_SctyCtgyNm**: Security category cannot be null
6. **accepted_values_securityTypeId**: Security type ID must be valid

---

## Configuration

### meltano.yml (Key Sections)

```yaml
default_environment: dev
project_id: 019b660c-23f3-7921-b6d9-b7924c6d6508

plugins:
  extractors:
    - name: tap-csv
      config:
        files:
          - entity: b3_instruments
            path: InstrumentsConsolidatedFile_clean.csv
            keys: [TckrSymb]
            delimiter: ";"

  loaders:
    - name: target-postgres
      config:
        host: localhost
        port: 5432
        database: core_ledger_db
        user: postgres
        default_target_schema: public
        load_method: overwrite

  transformers:
    - name: dbt-postgres
      config:
        project_dir: $MELTANO_PROJECT_ROOT/transform
        profiles_dir: $MELTANO_PROJECT_ROOT/transform
        target: dev
        profile: b3_etl
```

### Environment Variables

The `.env` file should contain:
```bash
TARGET_POSTGRES_PASSWORD=postgres
```

---

## Data Files

### Raw Data: InstrumentsConsolidatedFile_20251226_1.csv
- Source: Brazilian B3 stock exchange
- Format: Semicolon-delimited CSV
- Contains: Financial instruments (BDRs, funds, equities, options, futures)
- Size: ~22 MB (~150,000+ instruments)
- Fields: Ticker symbols, ISIN codes, asset descriptions, trading dates, pricing info

### Preprocessed Data: InstrumentsConsolidatedFile_clean.csv
- Created by: `extract/preprocess_b3_instruments.sh`
- Purpose: Cleans semicolons within quoted fields to prevent parsing errors
- Required: Must run preprocessing before the pipeline

---

## Common Workflows

### Full Refresh

```bash
# Clear state and run full pipeline
meltano state clear tap-csv-to-target-postgres
bash extract/preprocess_b3_instruments.sh
meltano run b3_instruments_pipeline
```

### Update Security Type Mappings

1. Edit `transform/models/marts/b3_instruments_enriched.sql`
2. Update the CASE statement for `securityTypeId`
3. Run: `meltano run dbt-postgres:run dbt-postgres:test`
4. Validate: `python validate_security_types.py`

### Debug DBT Models

```bash
# Compile SQL without running
meltano invoke dbt-postgres compile

# View compiled SQL
cat transform/target/compiled/b3_etl/models/marts/b3_instruments_enriched.sql
```

---

## Environment Management

```bash
# List environments
meltano environment list

# Run in specific environment
meltano --environment=dev run b3_instruments_pipeline
meltano --environment=staging run b3_instruments_pipeline
meltano --environment=prod run b3_instruments_pipeline
```

---

## Logging and Debugging

```bash
# Verbose logging
meltano --log-level debug run b3_instruments_pipeline

# View DBT logs
cat transform/logs/dbt.log

# JSON format for parsing
meltano --log-format json run b3_instruments_pipeline
```

---

## Troubleshooting

### "No such file: InstrumentsConsolidatedFile_clean.csv"

Run the preprocessing script first:
```bash
bash extract/preprocess_b3_instruments.sh
```

### Database Connection Failed

1. Ensure PostgreSQL is running: `docker compose up -d postgres` (from repo root)
2. Check password: `export TARGET_POSTGRES_PASSWORD=postgres`
3. Verify connection: `meltano config target-postgres test`

### DBT Test Failures

```bash
# View test results
meltano invoke dbt-postgres test --store-failures

# Check failed records
psql -h localhost -U postgres -d core_ledger_db -c "SELECT * FROM dbt_test__audit.<test_name>"
```

### Plugin Not Installed

```bash
meltano install
# Or for specific plugin:
meltano install extractor tap-csv
```

---

## Documentation

- **B3 Data Mapping**: `docs/etl/b3_mapping.md` (column naming conventions)
- **Security Type Mapping**: `docs/etl/b3_type_mapping.md`
- **ETL README**: `docs/etl/README.md` (comprehensive pipeline documentation)
- **Official Meltano docs**: https://docs.meltano.com
- **Meltano Hub**: https://hub.meltano.com
- **DBT docs**: https://docs.getdbt.com
