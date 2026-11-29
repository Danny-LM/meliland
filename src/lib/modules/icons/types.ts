export interface IconDefinition {
	id: string;
	label: string;
	viewBox: string;
	attrs: Readonly<Record<string, string>>;
	body: string;
	hasInternalIds: boolean;
}

export type ParseResult =
    | { ok: true; icon: IconDefinition }
    | { ok: false; reason: string };
