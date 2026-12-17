import { type BbPluginApi } from "@get-bb/plugin-sdk";

/** The thinking box is UI only; bb requires a server entry, so this one does nothing. */
export default async function plugin(_bb: BbPluginApi) {}
