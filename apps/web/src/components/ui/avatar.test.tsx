import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vite-plus/test";

import {
  Avatar,
  avatarGradient,
  avatarShape,
  avatarSquares,
  AvatarStack,
  initials,
} from "./avatar";

const address = "0x71c4b2e19f3a8d0c6e55a2b9d1f04e7c3a9a2f00";

describe("<Avatar />", () => {
  test("without a picture: squares by default, and the name for screen readers", () => {
    const { container } = render(() => <Avatar name="Sol Ortega" address={address} />);
    expect(container.querySelectorAll("rect")).toHaveLength(16);
    expect(container).not.toHaveTextContent("SO");
    expect(screen.getByText("Sol Ortega")).toHaveClass("sr-only");
  });

  test("the gradient look carries initials", () => {
    const { container } = render(() => (
      <Avatar name="Sol Ortega" address={address} look="gradient" />
    ));
    expect(container).toHaveTextContent("SO");
    expect(container.querySelector("rect")).toBeNull();
  });

  test("the shapes look draws one shape on a disc, without initials", () => {
    const { container } = render(() => (
      <Avatar name="Sol Ortega" address={address} look="shapes" />
    ));
    expect(container.querySelectorAll("rect")).toHaveLength(1);
    expect(container.querySelectorAll("path")).toHaveLength(1);
    expect(container).not.toHaveTextContent("SO");
    expect(screen.getByText("Sol Ortega")).toHaveClass("sr-only");
  });

  test("the same address always gives the same shape, in any case", () => {
    expect(avatarShape(address)).toEqual(avatarShape(address.toUpperCase()));
  });

  test("addresses spread over many shapes", () => {
    const seen = new Set(
      Array.from({ length: 200 }, (_, i) => {
        const shape = avatarShape(`0x${i.toString(16).padStart(40, "0")}`);
        return `${shape.d} ${shape.turn}`;
      }),
    );
    expect(seen.size).toBeGreaterThan(30);
  });

  test("decorative hides it from screen readers", () => {
    const { container } = render(() => <Avatar name="mira" address={address} decorative />);
    expect(container.querySelector("[data-slot=avatar]")).toHaveAttribute("aria-hidden", "true");
  });

  test("the same address always gives the same gradient, in any case", () => {
    expect(avatarGradient(address)).toEqual(avatarGradient(address.toUpperCase()));
  });

  test("squares mirror left to right", () => {
    const cells = avatarSquares(address);
    expect(cells).toHaveLength(16);
    for (const cell of cells) {
      const mirror = cells.find((other) => other.x === 3 - cell.x && other.y === cell.y);
      expect(mirror?.fill).toBe(cell.fill);
    }
  });

  test("initials", () => {
    expect(["@mira", "jonas.eth", "Sol Ortega", "kai_dev"].map(initials)).toEqual([
      "MI",
      "JO",
      "SO",
      "KD",
    ]);
  });
});

describe("<AvatarStack />", () => {
  test("a named list that shows max avatars, then how many more", () => {
    const people = ["a", "b", "c", "d", "e"].map((key) => ({ key, name: key }));
    render(() => <AvatarStack label="Founders" people={people} max={3} />);
    const list = screen.getByRole("list", { name: "Founders" });
    expect(list.querySelectorAll("li")).toHaveLength(4);
    expect(screen.getByText("and 2 more")).toBeInTheDocument();
  });
});
