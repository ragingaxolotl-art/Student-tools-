// Line icons use a single 24-unit grid for controls and the format picker.
const strokes = {
  book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  history:'M3 4v5h5 M3.4 9a9 9 0 1 1 1 8M12 7v5l3 2',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  down:'m6 9 6 6 6-6',
  dice:'M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3ZM7.5 7h.2M16.3 7h.2M12 12h.2M7.5 17h.2M16.3 17h.2',
  shuffle:'M3 6h2q3 0 5 4l4 6q2 2 5 2h2m-3-3 3 3-3 3M3 18h2q2 0 4-3m5-6q2-3 5-3h2m-3-3 3 3-3 3',
  stars:'M10 5c0 6 1 7 7 8-6 1-7 2-7 8-1-6-2-7-8-8 6-1 7-2 8-8ZM18 2v6m-3-3h6M19 16v5m-2.5-2.5h5',
  edit:'m4 15 11-11q2-2 4 0l1 1q2 2 0 4L9 20l-6 1zM14 5l5 5M4 15l5 5',
  sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q6 7 0 14',
  stop:'M5 5h14v14H5z',
  copy:'M11 8h8q2 0 2 2v9q0 2-2 2h-8q-2 0-2-2v-9q0-2 2-2ZM15 5q0-2-2-2H5Q3 3 3 5v9q0 2 2 2h1',
  download:'M12 3v12m-5-5 5 5 5-5M3 15v4q0 2 2 2h14q2 0 2-2v-4',
  picture:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM4 17l5-5 3 3 3-3 6 6M16 7a1.4 1.4 0 1 0 0 2.8A1.4 1.4 0 1 0 16 7Z',
  page:'M5 2h10l5 5v15H5zM14 2v6h6M8 12h9M8 16h6',
  printer:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM16 11.5h1',
  undo:'M9 5 3 11l6 6M3 11h12q6 0 6 7',
  redo:'m15 5 6 6-6 6m6-6H9q-6 0-6 7',
  refresh:'M21 3v6h-6M3 21v-6h6M21 9A9.5 9.5 0 0 0 4 7M3 15a9.5 9.5 0 0 0 17 2',
  x:'M5 5l14 14M19 5 5 19',
  search:'M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 1 0 0-15M16 16l5 5',
  quick:'m14 2-11 12h8l-1 8 11-13h-8z',
  free:'M2 7q5-4 10 0t10 0M2 13q5-4 10 0t10 0M2 19q5-4 10 0t10 0',
  haiku:'M3 21 16 8M7 17C-1 6 16 6 21 3c0 9-1 18-14 14Z',
  acrostic:'M2 14 6 4l4 10M4 10h4M14 6h7M14 12h7M3 19h18',
  cinquain:'M9 3h6M6 7h12M4 11h16M2 15h20M9 19h6',
  tanka:'M21 15A9 9 0 0 1 9 3a9.5 9.5 0 1 0 12 12Z',
  limerick:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M8 14q4 5 8 0M8 9h.5M15.5 9h.5',
  couplets:'M3 4h18M3 8h15M3 15h18M3 19h15',
  sonnet:'M4 3h16v18H4zM8 7h8M8 11h8M8 15h5',
  love:'M12 21 4 13C-4 5 7 0 12 7c5-7 16-2 8 6z',
  concrete:'M12 2 22 12 12 22 2 12Z'
};
strokes.line=strokes.edit;
strokes.villanelle=strokes.refresh;
strokes.narrative=strokes.book;
strokes.alliteration=strokes.acrostic;
export function icon(name) {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('fill',name==='stop'?'currentColor':'none');
  svg.setAttribute('stroke','currentColor');
  svg.setAttribute('stroke-width','1.9');
  svg.setAttribute('stroke-linecap','round');
  svg.setAttribute('stroke-linejoin','round');
  const path = document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',strokes[name]);
  svg.append(path);
  return svg;
}
