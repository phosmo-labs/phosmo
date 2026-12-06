import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vite-plus/test";

import { EmptyState } from "./empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table";

describe("<Table />", () => {
  test("column headers name their cells; numeric ones align right", () => {
    render(() => (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Backer</TableHead>
            <TableHead numeric>Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>mira</TableCell>
            <TableCell numeric>250 MON</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    ));
    const amount = screen.getByRole("columnheader", { name: "Amount" });
    expect(amount).toHaveAttribute("scope", "col");
    expect(amount).toHaveClass("text-right");
    expect(screen.getByRole("cell", { name: "250 MON" })).toHaveClass("text-right");
  });
});

describe("<EmptyState />", () => {
  test("title, description and the next step", () => {
    render(() => (
      <EmptyState title="No commitments yet" description="Seeds you back show up here.">
        <button type="button">Discover seeds</button>
      </EmptyState>
    ));
    expect(screen.getByText("No commitments yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Discover seeds" })).toBeInTheDocument();
  });

  test("builds its icon once, so hydration finds the server's", () => {
    let built = 0;
    const Icon = () => {
      built++;
      return <svg data-testid="icon" />;
    };
    render(() => <EmptyState icon={<Icon />} title="No commitments yet" />);
    expect(built).toBe(1);
    expect(screen.getByTestId("icon").parentElement).toHaveAttribute("aria-hidden", "true");
  });
});
