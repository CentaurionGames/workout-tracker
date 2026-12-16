import type { CSSProperties, ReactNode } from 'react';
import { DialSkin, DialStill } from '../game/skins';

/** A dial to look at, not to turn. */
export const DialPicture = ({ finish, small, style, children }: { finish: string; small?: boolean; style?: CSSProperties; children?: ReactNode }) => (
  <div className={`dial ${small ? 'mini' : 'past'}`} data-finish={finish} style={style} aria-hidden="true">
    <div className="dial-skin"><DialSkin finish={finish} /></div><div className="dial-still"><DialStill finish={finish} /></div><div className="dial-hub" />
    {!small && <div className="dial-ticks" />}{children}
  </div>
);
