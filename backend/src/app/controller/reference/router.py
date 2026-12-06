from typing import Annotated

from fastapi import APIRouter, Depends, File, UploadFile
from pydantic import BaseModel, Field

from app.controller import state
from app.controller.errors import ErrorResponse
from app.controller.runs.report_schema import ResourceSchema
from app.controller.uploads import read_upload
from app.domain.links import LINKS, TABLES
from app.domain.reference import Catalog
from app.usecase.reference import ReferenceQueries, RuleBook, ShopRulesEditor

router = APIRouter(tags=["reference"])


class MachineSchema(BaseModel):
    machine_id: str
    model: str
    equipment_type: str
    cnc_type: str
    available: bool
    operation_ids: list[str]
    capacity_mm: tuple[float, float, float]
    tool_slots: int
    max_spindle_rpm: float | None
    max_feed_mm_min: float | None
    positioning_limit_mm: float | None
    constraints: str
    load_pct: float
    kind: str | None = None


class OperationSchema(BaseModel):
    operation_id: str
    name: str
    method: str
    machine_ids: list[str]
    transition_ids: list[str]
    control: str
    measurement_ids: list[str]
    setup_min: float
    piece_min: float
    note: str


class TransitionSchema(BaseModel):
    transition_id: str
    operation_id: str
    action: str
    tool_id: str | None
    workholding_ids: list[str] = Field(validation_alias="fixture_ids")
    cutting_mode_id: str | None


class CuttingModeSchema(BaseModel):
    cutting_mode_id: str
    material: str
    tool_id: str
    machine_ids: list[str]
    rpm: tuple[float, float]
    feed: tuple[float, float]
    depth: tuple[float, float] | None
    note: str


class NormSchema(BaseModel):
    norm_id: str
    section: str
    text: str


class FeatureRuleSchema(BaseModel):
    rule_id: str
    feature_type: str
    precision_only: bool
    operation_ids: list[str]
    rationale: str


class CatalogResourceSchema(ResourceSchema):
    family: str | None = None
    shape: str | None = None


class CatalogResponse(BaseModel):
    machines: list[MachineSchema]
    operations: list[OperationSchema]
    transitions: list[TransitionSchema]
    resources: list[CatalogResourceSchema]
    modes: list[CuttingModeSchema]
    norms: list[NormSchema]
    rules: list[FeatureRuleSchema]

    @classmethod
    def of(cls, catalog: Catalog) -> "CatalogResponse":
        response = cls.model_validate(catalog, from_attributes=True)
        policy = catalog.policy
        for machine in response.machines:
            kind = policy.machine_kind(machine.machine_id)
            machine.kind = kind.value if kind else None
        for resource in response.resources:
            role = policy.tool(resource.resource_id)
            resource.family = role.family.value if role else None
            resource.shape = role.shape.value if role else None
        return response


class TableSchema(BaseModel):
    table_id: str
    name: str


class ColumnLinkSchema(BaseModel):
    source_table: str
    source_column: str
    target_table: str
    target_column: str
    many: bool


class LinksResponse(BaseModel):
    tables: list[TableSchema]
    links: list[ColumnLinkSchema]


@router.get(
    "/reference/catalog", response_model=CatalogResponse, responses={503: {"model": ErrorResponse}}
)
async def catalog(
    reference: Annotated[ReferenceQueries, Depends(state.reference)],
) -> CatalogResponse:
    return CatalogResponse.of(await reference.catalog())


UPLOAD_ERRORS: dict[int | str, dict[str, object]] = {
    422: {"model": ErrorResponse},
    503: {"model": ErrorResponse},
}


@router.put("/reference/norms", response_model=CatalogResponse, responses=UPLOAD_ERRORS)
async def replace_norms(
    editor: Annotated[ShopRulesEditor, Depends(state.shop_rules)],
    file: Annotated[UploadFile, File()],
) -> CatalogResponse:
    data = await read_upload(file, "norms")
    return CatalogResponse.of(await editor.replace(RuleBook.NORMS, file.filename or "A04", data))


@router.put("/reference/rules", response_model=CatalogResponse, responses=UPLOAD_ERRORS)
async def replace_rules(
    editor: Annotated[ShopRulesEditor, Depends(state.shop_rules)],
    file: Annotated[UploadFile, File()],
) -> CatalogResponse:
    data = await read_upload(file, "rules")
    name = file.filename or "feature_rules"
    return CatalogResponse.of(await editor.replace(RuleBook.RULES, name, data))


@router.get("/reference/links", response_model=LinksResponse)
async def links() -> LinksResponse:
    return LinksResponse(
        tables=[TableSchema(table_id=t, name=n) for t, n in TABLES],
        links=[ColumnLinkSchema.model_validate(link, from_attributes=True) for link in LINKS],
    )
