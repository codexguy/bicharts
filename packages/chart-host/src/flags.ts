// @bicharts/chart-host/flags - the country flag set, bundled SYNCHRONOUSLY, for a host that cannot load it late (a
// Power BI visual). Importing this entry registers the set with the same cache loadFlags() fills.
import { FLAG_SET, FLAG_SVGS } from "./flags.generated";
import { registerFlags } from "./flagsLazy";

registerFlags(FLAG_SVGS);

export { FLAG_SET, FLAG_SVGS };
export { flagDataUri, countryFlagsOption, registerFlags, flagsLoaded } from "./flagsLazy";
// The column reading is shape-core's countryFlagColumns: a host that bundles this entry already has shape-core.
export type { CountryFlagColumns } from "./flagsLazy";
