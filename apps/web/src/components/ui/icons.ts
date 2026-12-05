// Every icon the app uses, imported one module per icon so each build ships
// only these. Never import a package root here: `@lucide/solid` and
// `@web3icons/core` roots are barrels over every icon.

// Lucide (ISC): Solid components.
export { default as Check } from "@lucide/solid/icons/check";
export { default as Copy } from "@lucide/solid/icons/copy";
export { default as Info } from "@lucide/solid/icons/info";
export { default as LoaderCircle } from "@lucide/solid/icons/loader-circle";
export { default as Plus } from "@lucide/solid/icons/plus";
export { default as X } from "@lucide/solid/icons/x";

// web3icons (MIT): SVG strings, rendered with <Web3Icon svg={…} />.
export { default as networkMonad } from "@web3icons/core/svgs/networks/branded/monad.svg.js";
