// Helpers for the browser tests (*.browser.test.tsx): the same small page with
// each overlay on it, and real mouse, wheel and finger input. The input goes
// through Chrome's debugger, so the browser itself scrolls and picks what is
// under the pointer, as it does for a person.

import { render, screen } from "@solidjs/testing-library";
import type { ParentProps } from "solid-js";
import { afterEach, expect, vi } from "vite-plus/test";
import { cdp, userEvent } from "vite-plus/test/browser/context";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "./alert-dialog";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "./dialog";
import { Drawer, DrawerClose, DrawerContent, DrawerTitle, DrawerTrigger } from "./drawer";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./menu";
import { Popover, PopoverClose, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover";

export type OverlayProps = {
  dismissible?: boolean;
  onOpenChange?: (open: boolean, details: { reason: string }) => void;
};

// Each opens from "Open" and holds "First" and "Last". `presentation="auto"`
// makes it a sheet in the phone project and leaves it alone in the desktop one.
const overlays = {
  Dialog: (props: OverlayProps) => (
    <Dialog {...props}>
      <DialogTrigger>Open</DialogTrigger>
      <DialogContent showClose={false}>
        <DialogTitle>Overlay</DialogTitle>
        <DialogClose>First</DialogClose>
        <DialogClose>Last</DialogClose>
      </DialogContent>
    </Dialog>
  ),
  AlertDialog: (props: OverlayProps) => (
    <AlertDialog {...props}>
      <AlertDialogTrigger>Open</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>Overlay</AlertDialogTitle>
        <AlertDialogClose>First</AlertDialogClose>
        <AlertDialogClose>Last</AlertDialogClose>
      </AlertDialogContent>
    </AlertDialog>
  ),
  Drawer: (props: OverlayProps) => (
    <Drawer {...props}>
      <DrawerTrigger>Open</DrawerTrigger>
      <DrawerContent>
        <DrawerTitle>Overlay</DrawerTitle>
        <DrawerClose>First</DrawerClose>
        <DrawerClose>Last</DrawerClose>
      </DrawerContent>
    </Drawer>
  ),
  Popover: (props: OverlayProps) => (
    <Popover presentation="auto" {...props}>
      <PopoverTrigger>Open</PopoverTrigger>
      <PopoverContent>
        <PopoverTitle>Overlay</PopoverTitle>
        <PopoverClose>First</PopoverClose>
        <PopoverClose>Last</PopoverClose>
      </PopoverContent>
    </Popover>
  ),
  Menu: (props: OverlayProps) => (
    <Menu presentation="auto" {...props}>
      <MenuTrigger>Open</MenuTrigger>
      <MenuContent aria-label="Overlay">
        <MenuItem value="first">First</MenuItem>
        <MenuItem value="last">Last</MenuItem>
      </MenuContent>
    </Menu>
  ),
};

export type OverlayName = keyof typeof overlays;

/** A page taller than the screen, with a button at the top left that no overlay covers. */
function Page(props: ParentProps<{ onBehind?: () => void }>) {
  return (
    <main class="flex h-[3000px] flex-col items-start gap-4 p-4">
      <button type="button" onClick={() => props.onBehind?.()}>
        Behind
      </button>
      {props.children}
    </main>
  );
}

/** `expect.poll`, once a frame. */
export const poll = <T,>(read: () => T) => expect.poll(read, { interval: 16 });

export const button = (name: string) => screen.getByRole("button", { name, hidden: true });
/** The open Dialog, Alert Dialog, Drawer, Popover or Menu. */
export const overlay = () =>
  screen.queryByRole("dialog") ?? screen.queryByRole("alertdialog") ?? screen.queryByRole("menu");
export const closed = () => poll(overlay).toBeNull();

function renderPage(name: OverlayName, props: OverlayProps) {
  const onBehind = vi.fn();
  const Overlay = overlays[name];
  render(() => (
    <Page onBehind={onBehind}>
      <Overlay {...props} />
    </Page>
  ));
  return { onBehind, behind: centre(button("Behind")) };
}

/** Opens an overlay from its trigger with Enter, so focus starts there and moves inside. */
export async function openWithKeyboard(name: OverlayName, props: OverlayProps = {}) {
  const shown = renderPage(name, props);
  button("Open").focus();
  await userEvent.keyboard("{Enter}");
  await poll(() => document.activeElement).toHaveTextContent("First");
  return { ...shown, popup: overlay()! };
}

/** Taps an overlay open and waits for the sheet to come to rest. */
export async function openSheet(name: OverlayName, props: OverlayProps = {}) {
  const shown = renderPage(name, props);
  await tap(centre(button("Open")));
  await poll(overlay).toBeVisible();
  const sheet = overlay()!;
  await settled(sheet);
  const { x, top } = sheet.getBoundingClientRect();
  // Where a finger takes hold: at the top left, clear of the buttons.
  return { ...shown, sheet, rest: top, grip: { x: x + 40, y: top + 14 } };
}

export type Point = { x: number; y: number };

export function centre(el: Element): Point {
  const box = el.getBoundingClientRect();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

const nextFrame = () => new Promise(requestAnimationFrame);
export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Resolves once the element has stopped moving, for six frames: 100 ms, or longer on a slow machine. */
export async function settled(el: Element) {
  let last = "";
  for (let still = 0; still < 6; await nextFrame()) {
    const { x, y } = el.getBoundingClientRect();
    still = `${x} ${y}` === last ? still + 1 : 0;
    last = `${x} ${y}`;
  }
}

// Tests run in an iframe; the debugger counts from the page around it.
function onPage(point: Point) {
  const frame = window.frameElement?.getBoundingClientRect();
  return { x: point.x + (frame?.x ?? 0), y: point.y + (frame?.y ?? 0) };
}

const sendMouse = (type: "mousePressed" | "mouseMoved" | "mouseReleased", point: Point) =>
  cdp().send("Input.dispatchMouseEvent", {
    type,
    ...onPage(point),
    button: "left",
    buttons: type === "mouseReleased" ? 0 : 1,
    clickCount: 1,
  });

/** A click at a point, on whatever is there. */
export async function press(point: Point) {
  await sendMouse("mousePressed", point);
  await sendMouse("mouseReleased", point);
}

/**
 * Turns the mouse wheel at a point and waits for the page to stop moving. It
 * moves a frame later, and on a slow machine one frame can take over 100 ms.
 */
export async function wheel(point: Point, deltaY: number) {
  await cdp().send("Input.dispatchMouseEvent", {
    type: "mouseWheel",
    ...onPage(point),
    deltaX: 0,
    deltaY,
  });
  await settled(document.documentElement);
}

const sendTouch = (type: "touchStart" | "touchMove" | "touchEnd", at?: Point) =>
  cdp().send("Input.dispatchTouchEvent", { type, touchPoints: at ? [onPage(at)] : [] });

let touching = false;
export const finger = {
  down(at: Point) {
    touching = true;
    return sendTouch("touchStart", at);
  },
  move: (at: Point) => sendTouch("touchMove", at),
  up() {
    touching = false;
    return sendTouch("touchEnd");
  },
};

// A test that fails mid-drag must not leave its finger on the next one's screen.
afterEach(async () => {
  if (touching) await finger.up();
});

export async function tap(point: Point) {
  await finger.down(point);
  await finger.up();
}

type Drag = {
  /** How far down (negative: up), in pixels. */
  by: number;
  /** How long the move takes. */
  ms?: number;
  /** Stand still this long before letting go. */
  hold?: number;
};

export async function drag(
  from: Point,
  { by, ms = 160, hold = 0 }: Drag,
  pointer: { down(at: Point): Promise<unknown>; move(at: Point): Promise<unknown> } = finger,
) {
  const steps = Math.max(2, Math.round(ms / 16));
  await pointer.down(from);
  for (let step = 1; step <= steps; step++) {
    await wait(16);
    await pointer.move({ x: from.x, y: from.y + (by * step) / steps });
  }
  if (hold) await wait(hold);
}

/**
 * Leaves only this much of the page in sight while the page keeps its full
 * height, as Safari does with the strip behind its bottom toolbar.
 */
export const showOnly = (height: number) =>
  cdp().send("Emulation.setDeviceMetricsOverride", {
    width: innerWidth,
    height,
    deviceScaleFactor: 1,
    mobile: true,
  });

/**
 * A drag that lets go while still moving, so the browser carries on by itself.
 * How far depends on the machine: make `by` more than half the sheet. Chrome's
 * own `Input.synthesizeScrollGesture` won't do, as on Linux it never moves.
 */
export async function swipe(from: Point, options: Drag) {
  await drag(from, options);
  await finger.up();
}

/** Drags with the mouse button held. The button stays down until the returned function runs. */
export async function mouseDrag(from: Point, options: Drag) {
  await drag(from, options, {
    down: (point) => sendMouse("mousePressed", point),
    move: (point) => sendMouse("mouseMoved", point),
  });
  return () => sendMouse("mouseReleased", { x: from.x, y: from.y + options.by });
}
