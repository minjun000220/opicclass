import { QTYPE_MAP } from '@shared/qtypes.js';

export const LevelBadge = ({ level }) => <span className={`lv lv${level}`}>Lv.{level}</span>;

export const TypeBadge = ({ type }) => {
  const t = QTYPE_MAP[type] || QTYPE_MAP.etc;
  return <span className={`qt qt-${type || 'etc'}`} title={t.hint}>{t.ko}</span>;
};
