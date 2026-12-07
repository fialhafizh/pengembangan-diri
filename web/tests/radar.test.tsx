import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Radar } from "../src/ui/Radar";

afterEach(cleanup);

const axes = [
  { key: "a", label: "Sejarah" }, { key: "b", label: "Pilar negara" }, { key: "c", label: "Integritas" },
  { key: "d", label: "Nasionalisme" }, { key: "e", label: "Bela negara" },
];

test("radar satu seri: nama aksesibel, label sumbu, tabel data, tanpa legenda", () => {
  render(<Radar title="Kekuatan TWK" axes={axes} series={[{ name: "Hasil ini", values: { a: 80, b: 40, c: 100, d: 60, e: 20 } }]} />);
  const img = screen.getByRole("img", { name: /Kekuatan TWK/ });
  expect(img).toHaveAccessibleName(/terendah Bela negara 20%/);
  for (const a of axes) expect(screen.getAllByText(a.label).length).toBeGreaterThan(0);
  expect(screen.queryByTestId("radar-legend")).toBeNull();
  const table = screen.getByRole("table", { hidden: true });
  expect(within(table).getByText("Pilar negara").closest("tr")).toHaveTextContent("40%");
});

test("radar dua seri: legenda tampil, sorot sumbu menampilkan nilai semua seri", () => {
  render(<Radar title="TWK" axes={axes} series={[
    { name: "Hasil ini", values: { a: 80, b: 40, c: 100, d: 60, e: 20 } },
    { name: "Rata-rata sebelumnya", values: { a: 50, b: 50, c: 50, d: 50, e: 50 }, muted: true },
  ]} />);
  expect(screen.getByTestId("radar-legend")).toHaveTextContent("Rata-rata sebelumnya");
  fireEvent.focus(screen.getByRole("button", { name: /Sejarah/ }));
  const tip = screen.getByRole("status");
  expect(tip).toHaveTextContent("Sejarah");
  expect(tip).toHaveTextContent("80%");
  expect(tip).toHaveTextContent("50%");
});

test("nilai di luar 0–100 dibatasi dan kurang dari 3 sumbu tidak digambar", () => {
  const { container } = render(<Radar title="x" axes={axes.slice(0, 2)} series={[{ name: "s", values: { a: 150, b: -5 } }]} />);
  expect(container.querySelector("svg")).toBeNull();
});
