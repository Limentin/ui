import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";

import { Providers } from "@/app";
import { LineChart, type Series } from "@/components/line-chart";

const series = (name: string, ...values: number[]): Series => ({
  name,
  points: values.map((value, index) => ({ at: index * 2000, value })),
});
const show = (...all: Series[]) =>
  render(<LineChart label="Requests" series={all} />, { wrapper: Providers });

it("says that it waits until there are two moments", () => {
  show(series("shop", 1));
  expect(screen.queryByRole("img")).not.toBeInTheDocument();
});

it("tells all values of the moment under the pointer", () => {
  show(series("shop", 1, 42), series("blog", 1, 7));
  // The chart is 640 wide here, and the last moment is at its right end.
  fireEvent.pointerMove(screen.getByRole("img", { name: "Requests" }), { clientX: 630 });
  expect(screen.getByText("42")).toBeInTheDocument();
  expect(screen.getByText("7")).toBeInTheDocument();
});

it("adds up what has no colour of its own", () => {
  show(...Array.from({ length: 10 }, (_, index) => series(`server ${index}`, 1, 1)));
  expect(screen.getAllByRole("listitem")).toHaveLength(8);
  expect(screen.getByText("All others")).toBeInTheDocument();
});

it("can be read as a table, the newest first", () => {
  show(series("shop", 1, 2, 3));
  fireEvent.click(screen.getByRole("button", { name: "Show as a table" }));
  const rows = screen.getAllByRole("row").slice(1);
  expect(rows.map((row) => within(row).getAllByRole("cell")[1]?.textContent)).toEqual([
    "3",
    "2",
    "1",
  ]);
});
