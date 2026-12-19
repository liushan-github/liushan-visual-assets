'use client';

import { PsdTitleArtwork } from '../../../src/lib/components/PsdTitles';
import { getPsdTitleStyle } from './catalog.js';
export { PSD_TITLE_STYLES, getPsdTitleStyle, getPsdTitleStyles } from './catalog.js';

function render(category, { variant, ...props }) {
  const entry = getPsdTitleStyle(variant);
  if (entry?.category !== category) return null;
  return <PsdTitleArtwork {...props} entry={entry} renderMode="code" original={false} />;
}

export const DvMainTitle = props => render('main', props);
export const DvSectionTitle = props => render('section', props);
export const DvFramedTitle = props => render('framed', props);
