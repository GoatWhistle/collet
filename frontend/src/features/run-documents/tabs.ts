import type { MessageKey } from "@/lib/i18n"

export type DocumentTab = "route" | "operations" | "control" | "sketch"

export const DOCUMENT_TABS: readonly DocumentTab[] = ["route", "operations", "control", "sketch"]

export const documentTabLabel: Record<DocumentTab, MessageKey> = {
  route: "documents.tabs.route.short",
  operations: "documents.tabs.operations.short",
  control: "documents.tabs.control.short",
  sketch: "documents.tabs.sketch.short",
}

export const documentTabTitle: Record<DocumentTab, MessageKey> = {
  route: "documents.tabs.route.full",
  operations: "documents.tabs.operations.full",
  control: "documents.tabs.control.full",
  sketch: "documents.tabs.sketch.full",
}

export const documentKind: Record<DocumentTab, string> = {
  route: "route_card",
  operations: "operation_cards",
  control: "operation_cards",
  sketch: "sketch",
}
