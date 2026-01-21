using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace CoreLedger.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class RemoveTransactionAndFundEntities : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Use raw SQL to drop tables only if they exist (avoids errors in fresh/test databases)
            migrationBuilder.Sql("DROP TABLE IF EXISTS transaction_created_outbox_message CASCADE;");
            migrationBuilder.Sql("DROP TABLE IF EXISTS transaction_idempotency CASCADE;");
            migrationBuilder.Sql("DROP TABLE IF EXISTS transactions CASCADE;");
            migrationBuilder.Sql("DROP TABLE IF EXISTS funds CASCADE;");
            migrationBuilder.Sql("DROP TABLE IF EXISTS transaction_statuses CASCADE;");
            migrationBuilder.Sql("DROP TABLE IF EXISTS transaction_subtypes CASCADE;");
            migrationBuilder.Sql("DROP TABLE IF EXISTS transaction_types CASCADE;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "funds",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    base_currency = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: false),
                    code = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    created_by_user_id = table.Column<string>(type: "text", nullable: false),
                    inception_date = table.Column<DateTime>(type: "date", nullable: false),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    valuation_frequency = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_funds", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "transaction_created_outbox_message",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityAlwaysColumn),
                    last_error = table.Column<string>(type: "text", nullable: true),
                    occurred_on = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "NOW()"),
                    payload = table.Column<byte[]>(type: "bytea", nullable: false),
                    published_on = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    retry_count = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                    status = table.Column<short>(type: "smallint", nullable: false, defaultValue: (short)0),
                    type = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_transaction_created_outbox_message", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "transaction_statuses",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    long_description = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    short_description = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_transaction_statuses", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "transaction_types",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    long_description = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    short_description = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_transaction_types", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "transaction_subtypes",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    type_id = table.Column<int>(type: "integer", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    long_description = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    short_description = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_transaction_subtypes", x => x.id);
                    table.ForeignKey(
                        name: "FK_transaction_subtypes_transaction_types_type_id",
                        column: x => x.type_id,
                        principalTable: "transaction_types",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "transactions",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    fund_id = table.Column<int>(type: "integer", nullable: false),
                    security_id = table.Column<int>(type: "integer", nullable: true),
                    status_id = table.Column<int>(type: "integer", nullable: false),
                    transaction_subtype_id = table.Column<int>(type: "integer", nullable: false),
                    amount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    created_by_user_id = table.Column<string>(type: "text", nullable: false),
                    currency = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: false),
                    price = table.Column<decimal>(type: "numeric(18,8)", precision: 18, scale: 8, nullable: false),
                    quantity = table.Column<decimal>(type: "numeric(18,8)", precision: 18, scale: 8, nullable: false),
                    settle_date = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    trade_date = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_transactions", x => x.id);
                    table.ForeignKey(
                        name: "FK_transactions_funds_fund_id",
                        column: x => x.fund_id,
                        principalTable: "funds",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_transactions_securities_security_id",
                        column: x => x.security_id,
                        principalTable: "securities",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_transactions_transaction_statuses_status_id",
                        column: x => x.status_id,
                        principalTable: "transaction_statuses",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_transactions_transaction_subtypes_transaction_subtype_id",
                        column: x => x.transaction_subtype_id,
                        principalTable: "transaction_subtypes",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "transaction_idempotency",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityAlwaysColumn),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "NOW()"),
                    idempotency_key = table.Column<Guid>(type: "uuid", nullable: false),
                    transaction_id = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_transaction_idempotency", x => x.id);
                    table.ForeignKey(
                        name: "FK_transaction_idempotency_transactions_transaction_id",
                        column: x => x.transaction_id,
                        principalTable: "transactions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "IX_funds_code",
                table: "funds",
                column: "code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_funds_name",
                table: "funds",
                column: "name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_transaction_created_outbox_message_occurred_on",
                table: "transaction_created_outbox_message",
                column: "occurred_on");

            migrationBuilder.CreateIndex(
                name: "IX_transaction_created_outbox_message_status",
                table: "transaction_created_outbox_message",
                column: "status");

            migrationBuilder.CreateIndex(
                name: "IX_transaction_idempotency_idempotency_key",
                table: "transaction_idempotency",
                column: "idempotency_key",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_transaction_idempotency_transaction_id",
                table: "transaction_idempotency",
                column: "transaction_id");

            migrationBuilder.CreateIndex(
                name: "ix_transaction_statuses_short_description",
                table: "transaction_statuses",
                column: "short_description");

            migrationBuilder.CreateIndex(
                name: "ix_transaction_subtypes_short_description",
                table: "transaction_subtypes",
                column: "short_description");

            migrationBuilder.CreateIndex(
                name: "ix_transaction_subtypes_type_id",
                table: "transaction_subtypes",
                column: "type_id");

            migrationBuilder.CreateIndex(
                name: "ix_transaction_types_short_description",
                table: "transaction_types",
                column: "short_description");

            migrationBuilder.CreateIndex(
                name: "ix_transactions_fund_id",
                table: "transactions",
                column: "fund_id");

            migrationBuilder.CreateIndex(
                name: "ix_transactions_fund_trade_date",
                table: "transactions",
                columns: new[] { "fund_id", "trade_date" });

            migrationBuilder.CreateIndex(
                name: "ix_transactions_security_id",
                table: "transactions",
                column: "security_id");

            migrationBuilder.CreateIndex(
                name: "ix_transactions_settle_date",
                table: "transactions",
                column: "settle_date");

            migrationBuilder.CreateIndex(
                name: "ix_transactions_status_id",
                table: "transactions",
                column: "status_id");

            migrationBuilder.CreateIndex(
                name: "ix_transactions_trade_date",
                table: "transactions",
                column: "trade_date");

            migrationBuilder.CreateIndex(
                name: "ix_transactions_transaction_subtype_id",
                table: "transactions",
                column: "transaction_subtype_id");
        }
    }
}
