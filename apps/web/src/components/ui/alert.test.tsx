import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vite-plus/test";

import { Alert, AlertDescription, AlertTitle } from "./alert";
import { Card, CardContent, CardHeader, CardTitle } from "./card";

describe("<Alert />", () => {
  test("is not a live region by default", () => {
    render(() => (
      <Alert variant="danger">
        <AlertTitle>Seed failed</AlertTitle>
        <AlertDescription>Refunds are open.</AlertDescription>
      </Alert>
    ));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("Seed failed").closest("[data-slot=alert]")).toHaveAttribute(
      "data-variant",
      "danger",
    );
  });

  test("announce makes it an alert", () => {
    render(() => (
      <Alert announce>
        <AlertTitle>Transaction failed</AlertTitle>
      </Alert>
    ));
    expect(screen.getByRole("alert")).toHaveTextContent("Transaction failed");
  });
});

describe("<Card />", () => {
  test("renders its parts with slots and a size", () => {
    render(() => (
      <Card size="sm">
        <CardHeader>
          <CardTitle>Seed</CardTitle>
        </CardHeader>
        <CardContent>Body</CardContent>
      </Card>
    ));
    const card = screen.getByText("Body").closest("[data-slot=card]");
    expect(card).toHaveAttribute("data-size", "sm");
    expect(screen.getByText("Seed")).toHaveAttribute("data-slot", "card-title");
  });
});
