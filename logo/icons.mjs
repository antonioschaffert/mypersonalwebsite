// The icon tags for every page. Browsers remember an icon by its address, so raise the number whenever the icon changes.
export const ICON_VERSION = 2;
export const iconTags = `<link rel="icon" href="/favicon.ico?v=${ICON_VERSION}" sizes="32x32">
  <link rel="icon" href="/favicon.svg?v=${ICON_VERSION}" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=${ICON_VERSION}">`;
