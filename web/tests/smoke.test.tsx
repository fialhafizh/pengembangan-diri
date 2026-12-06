import { render, screen } from "@testing-library/react";
import App from "../src/App";

test("menampilkan nama situs", () => {
  render(<App />);
  expect(screen.getByText(/Pengembangan Diri/)).toBeInTheDocument();
});
