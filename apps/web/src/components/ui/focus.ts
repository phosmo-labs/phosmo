// Focus on a bordered field, shadcn-style: the border turns focus-ring (that
// edge carries the 3:1) and a soft halo fades in around it. Invalid fields do the
// same in danger. Buttons and borderless controls keep the crisp ring from
// base.css instead.
export const focusHalo =
  "focus-visible:border-focus-ring focus-visible:outline-3 focus-visible:outline-offset-0 focus-visible:outline-focus-halo aria-invalid:focus-visible:border-danger aria-invalid:focus-visible:outline-danger-halo";

// The same for an InputGroup, whose input inside takes the focus; the group
// isn't :focus-visible itself, so it needs the fade-in too.
export const focusHaloWithin =
  "has-[input:focus-visible]:animate-focus has-[input:focus-visible]:border-focus-ring has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-0 has-[input:focus-visible]:outline-focus-halo has-aria-invalid:has-[input:focus-visible]:border-danger has-aria-invalid:has-[input:focus-visible]:outline-danger-halo";
