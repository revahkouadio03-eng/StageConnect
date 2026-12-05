import { initiales, teinte } from '../lib/format.js';

export default function Avatar({ nom, classe = '' }) {
  return (
    <span className={`avatar ${classe}`.trim()} style={{ '--h': teinte(nom) }} aria-hidden="true">
      {initiales(nom)}
    </span>
  );
}
