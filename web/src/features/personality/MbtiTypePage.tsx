import { useParams } from "react-router-dom";
import { useData } from "../../lib/data";
import { ButtonLink } from "../../ui/Button";
import { EmptyState, ErrorState, Loading } from "../../ui/States";
import { ProfileView } from "./mbti/ProfileView";
import { TypeGrid } from "./mbti/TypeGrid";
import type { MbtiFullProfile, MbtiIndex } from "./mbti/types";

const VALID = /^[EI][SN][TF][JP]$/;

function TypeProfile({ type }: { type: string }) {
  const { data, error, retry } = useData<[MbtiFullProfile, MbtiIndex]>([`personality/mbti/${type}.json`, "personality/mbti/index.json"]);
  if (error) return <ErrorState onRetry={retry} />;
  if (!data) return <Loading label="Memuat profil…" />;
  return <ProfileView key={type} p={data[0]} index={data[1]} />;
}

/** /mbti/tipe → jelajah 16 tipe; /mbti/tipe/INFJ → profil lengkap. */
export function MbtiTypePage() {
  const { type } = useParams();
  const { data: index, error, retry } = useData<MbtiIndex>("personality/mbti/index.json");
  const code = type?.toUpperCase();
  if (code) {
    if (!VALID.test(code)) return <EmptyState title="Tipe tidak dikenal" body="Tipe MBTI terdiri atas 4 huruf, misalnya INFJ." action={<ButtonLink to="/mbti/tipe">Lihat 16 tipe</ButtonLink>} />;
    return <div className="mx-auto max-w-5xl"><TypeProfile type={code} /></div>;
  }
  if (error) return <ErrorState onRetry={retry} />;
  if (!index) return <Loading label="Memuat profil…" />;
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">16 tipe kepribadian</h1>
        <p className="mt-2 max-w-2xl text-graphite-2">Kenali kekuatan, cara berpikir, karier yang cocok, dan tokoh-tokoh dari setiap tipe. Belum tahu tipemu?</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <ButtonLink to="/mbti">Ikuti tes MBTI</ButtonLink>
          <ButtonLink to="/mbti/cocok" variant="secondary">Cek kecocokan dua tipe</ButtonLink>
        </div>
      </header>
      <TypeGrid index={index} />
    </div>
  );
}
