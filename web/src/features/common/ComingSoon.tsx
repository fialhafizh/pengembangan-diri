import { EmptyState } from "../../ui/States";
import { ButtonLink } from "../../ui/Button";

export function ComingSoon({ title }: { title: string }) {
  return <EmptyState title={title} body="Halaman ini sedang disiapkan." action={<ButtonLink to="/" variant="secondary">Kembali ke beranda</ButtonLink>} />;
}
