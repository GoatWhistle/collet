from dataclasses import dataclass


@dataclass(frozen=True, slots=True, kw_only=True)
class ColumnLink:
    source_table: str
    source_column: str
    target_table: str
    target_column: str
    many: bool


TABLES: tuple[tuple[str, str], ...] = (
    ("A02", "requirements"),
    ("A03", "task"),
    ("A05_01", "machines"),
    ("A05_02", "operations"),
    ("A05_03", "transitions"),
    ("A06_01", "resources"),
    ("A06_02", "modes"),
    ("A08", "readings"),
    ("A09", "events"),
    ("A10_03", "availability"),
    ("RULES", "feature_rules"),
)

LINKS: tuple[ColumnLink, ...] = (
    ColumnLink(
        source_table="A02",
        source_column="part_id",
        target_table="A03",
        target_column="part_id",
        many=False,
    ),
    ColumnLink(
        source_table="A02",
        source_column="measurement_id",
        target_table="A06_01",
        target_column="resource_id",
        many=False,
    ),
    ColumnLink(
        source_table="A02",
        source_column="feature_type",
        target_table="RULES",
        target_column="feature_type",
        many=False,
    ),
    ColumnLink(
        source_table="RULES",
        source_column="operation_ids",
        target_table="A05_02",
        target_column="operation_id",
        many=True,
    ),
    ColumnLink(
        source_table="A05_01",
        source_column="operation_ids",
        target_table="A05_02",
        target_column="operation_id",
        many=True,
    ),
    ColumnLink(
        source_table="A05_02",
        source_column="machine_ids",
        target_table="A05_01",
        target_column="machine_id",
        many=True,
    ),
    ColumnLink(
        source_table="A05_02",
        source_column="transition_ids",
        target_table="A05_03",
        target_column="transition_id",
        many=True,
    ),
    ColumnLink(
        source_table="A05_02",
        source_column="measurement_ids",
        target_table="A06_01",
        target_column="resource_id",
        many=True,
    ),
    ColumnLink(
        source_table="A05_03",
        source_column="operation_id",
        target_table="A05_02",
        target_column="operation_id",
        many=False,
    ),
    ColumnLink(
        source_table="A05_03",
        source_column="tool_id",
        target_table="A06_01",
        target_column="resource_id",
        many=False,
    ),
    ColumnLink(
        source_table="A05_03",
        source_column="fixture_ids",
        target_table="A06_01",
        target_column="resource_id",
        many=True,
    ),
    ColumnLink(
        source_table="A05_03",
        source_column="cutting_resource_id",
        target_table="A06_02",
        target_column="cutting_resource_id",
        many=False,
    ),
    ColumnLink(
        source_table="A06_01",
        source_column="machine_ids",
        target_table="A05_01",
        target_column="machine_id",
        many=True,
    ),
    ColumnLink(
        source_table="A06_02",
        source_column="tool_id",
        target_table="A06_01",
        target_column="resource_id",
        many=False,
    ),
    ColumnLink(
        source_table="A06_02",
        source_column="machine_ids",
        target_table="A05_01",
        target_column="machine_id",
        many=True,
    ),
    ColumnLink(
        source_table="A08",
        source_column="machine_id",
        target_table="A05_01",
        target_column="machine_id",
        many=False,
    ),
    ColumnLink(
        source_table="A09",
        source_column="machine_id",
        target_table="A05_01",
        target_column="machine_id",
        many=False,
    ),
    ColumnLink(
        source_table="A10_03",
        source_column="machine_id",
        target_table="A05_01",
        target_column="machine_id",
        many=False,
    ),
)
