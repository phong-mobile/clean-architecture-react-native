export enum ResponsiveMode {
  Mobile = 'mobile',
  Tablet = 'tablet',
  Desktop = 'desktop',
}

export function resolveResponsiveMode(width: number): ResponsiveMode {
  if (width >= 1024) return ResponsiveMode.Desktop;
  if (width >= 768) return ResponsiveMode.Tablet;
  return ResponsiveMode.Mobile;
}
