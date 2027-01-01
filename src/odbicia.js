// Otoczenie odbijane w powłoce samochodu. Kierunek w świecie jest ciągły
// przy obrocie kamery. Kolory i położenie słońca dostarcza sky.js.
// Bez położenia gracza, czasu i periodycznie zmienianych obrazów okolicy.
export const OTOCZENIE_AUT = `
  float niebosklon=smoothstep(-.095,.26,rr.y);
  float wysokosc=smoothstep(.04,.82,rr.y);
  float strona=.5+.5*dot(rr.xz,uSun.xz);
  vec3 grunt=uHaze*vec3(.135,.139,.145);
  vec3 horyzont=uHor*(.38+.25*strona);
  vec3 rc=mix(grunt,mix(horyzont,uTop*.74,wysokosc),niebosklon);
  // Szerokie pasmo rozproszonego światła nad linią zabudowy.
  float pas=rr.y-.17;
  rc+=uHor*(.092+.048*strona)*(.012/(.012+pas*pas));
`;
