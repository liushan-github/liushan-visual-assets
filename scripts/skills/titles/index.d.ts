import type { CSSProperties, ReactElement, ReactNode } from 'react';

export type PsdTitleCategory = 'main' | 'section' | 'framed';
export type PsdTitleRenderMode = 'code';
export interface PsdTitleConfig {
  /** SVG palette overrides in #RGB or #RRGGBB format. */
  primaryColor?: string;
  secondaryColor?: string;
  followTheme?: boolean;
}

export interface PsdTextBox {
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: number;
  italic?: boolean;
  color?: string;
  align?: 'left' | 'center' | 'right';
  vertical?: boolean;
}

export interface PsdTitleStyle {
  id: string;
  name: string;
  category: PsdTitleCategory;
  width: number;
  height: number;
  textBox?: PsdTextBox;
  role?: 'cover';
}

export const PSD_TITLE_STYLES: readonly PsdTitleStyle[];
export function getPsdTitleStyle(id: string): PsdTitleStyle | undefined;
export function getPsdTitleStyles(category: PsdTitleCategory): readonly PsdTitleStyle[];

interface TitleProps {
  /** The id of an exported style in this component's category. */
  variant: string;
  /** Omit for a text-free decoration. */
  title?: string;
  renderMode?: PsdTitleRenderMode;
  config?: PsdTitleConfig;
  className?: string;
  style?: CSSProperties;
}
export type DvMainTitleProps = TitleProps;
export type DvSectionTitleProps = TitleProps;
export interface DvFramedTitleProps extends TitleProps {
  /** Cover styles do not have a content area. */
  children?: ReactNode;
  contentStyle?: CSSProperties;
}
export function DvMainTitle(props: DvMainTitleProps): ReactElement | null;
export function DvSectionTitle(props: DvSectionTitleProps): ReactElement | null;
export function DvFramedTitle(props: DvFramedTitleProps): ReactElement | null;
