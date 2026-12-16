export function startClipsAtZero(clips){
  for(const clip of clips){
    const start=Math.min(...clip.tracks.filter(t=>t.times.length).map(t=>t.times[0]));
    if(Number.isFinite(start)&&start>0)for(const track of clip.tracks)track.shift(-start);
    clip.resetDuration();
  }
  return clips;
}
