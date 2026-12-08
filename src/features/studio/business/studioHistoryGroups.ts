import {
  groupViewVersions,
  parseViewVersion,
  type RemoteFizaImageVersion,
  type StudioViewGroup,
} from './studioViewVersionModel';

/**
 * STUDIO_RESULT_MULTIVIEW_QA.md — Fiza image roots are main designs,
 * their tagged child images are view subversions, not new main versions
 * or verified coin transactions. Untagged legacy edits remain accessible.
 */
export function splitStudioHistoryChildren<T extends RemoteFizaImageVersion>(
  parentId: number,
  children: T[]
): { viewGroups: StudioViewGroup[]; legacyChildren: T[] } {
  const entries = children.map((child) => ({
    child,
    parsed: parseViewVersion(child, parentId),
  }));

  return {
    viewGroups: groupViewVersions(entries.flatMap(({ parsed }) => (parsed ? [parsed] : []))),
    legacyChildren: entries.filter((item) => !item.parsed).map((item) => item.child),
  };
}
