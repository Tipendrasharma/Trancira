// "AQM0Vnz4XpkYXXYsBHiaHQacfok9ZDFxyz123.mp4" -> "AQM0Vnz4XpkYXXYsBHiaHQacfok9ZDF...mp4"
export const truncateFileName = (name = '', maxBase = 31) => {
  const match = name.match(/(\.[a-z0-9]{1,5})$/i);
  const ext = match ? match[1] : '';
  const base = ext ? name.slice(0, -ext.length) : name;
  if (base.length <= maxBase) return name;
  return `${base.slice(0, maxBase)}...${ext}`;
};