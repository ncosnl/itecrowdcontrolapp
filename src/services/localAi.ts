import { Area, busiestOf, quietestOf } from '@/data/areas';

export function generateAreaReply(question: string, areas: Area[]): string {
  const q = question.toLowerCase();
  const find = (id: string) => areas.find((a) => a.id === id) ?? areas[0];
  const quiet = quietestOf(areas);
  const busy = busiestOf(areas);

  if (q.includes('parking') || q.includes('park') || q.includes('car')) {
    const area = find('parking');
    return `Mall Parking is at ${area.capacity}% capacity (~${area.people} people). ${area.note} Peak: ${area.peakWindow}; quietest around ${area.quietWindow}.`;
  }
  if (q.includes('food court') || q.includes('lunch') || q.includes('eat') || q.includes('dining')) {
    const area = find('food-court');
    return `Food Court is at ${area.capacity}% with about ${area.people} people. ${area.note} Try during ${area.quietWindow} for a calmer visit.`;
  }
  if (q.includes('cinema') || q.includes('movie')) {
    const area = find('cinema');
    return `SM Cinema lobby is at ${area.capacity}% (${area.trend}). Screenings peak ${area.peakWindow}; the quietest window is ${area.quietWindow}.`;
  }
  if (q.includes('supermarket') || q.includes('grocery') || q.includes('groceries')) {
    const area = find('supermarket');
    return `SM Supermarket is at ${area.capacity}% capacity. ${area.note} Best time: ${area.quietWindow}.`;
  }
  if (q.includes('shop') || q.includes('store') || q.includes('appliance') || q.includes('tech')) {
    const store = find('sm-store');
    const tech = find('appliance-tech');
    return `The SM Store is at ${store.capacity}% while the Appliance & Tech Zone is a calm ${tech.capacity}%. Head to the tech zone for easier browsing.`;
  }
  if (q.includes('quiet') || q.includes('least crowded') || q.includes('not crowded') || q.includes('best area')) {
    return `The quietest area right now is ${quiet.name} at ${quiet.capacity}% (${quiet.category}). ${quiet.location}.`;
  }
  if (q.includes('busy') || q.includes('crowded') || q.includes('busiest')) {
    return `${busy.name} is the busiest area at ${busy.capacity}% — ${busy.note}`;
  }
  if (q.includes('floor')) {
    return `Floor levels right now: ${areas
      .filter((a) => a.category === 'Floors')
      .map((a) => `${a.name} ${a.capacity}%`)
      .join(', ')}.`;
  }
  if (q.includes('wing')) {
    return `Wing levels right now: ${areas
      .filter((a) => a.category === 'Wings')
      .map((a) => `${a.name} ${a.capacity}%`)
      .join(', ')}.`;
  }
  if (q.includes('best time') || q.includes('when') || q.includes('predict')) {
    return `The calmest window across the mall is around ${quiet.quietWindow}. Right now, ${quiet.name} is the quietest area at ${quiet.capacity}%.`;
  }
  if (q.includes('hello') || q.includes('hi') || q.includes('hey')) {
    return 'Kumusta! Ask me about any area of SM City Batangas — floors, wings, food court, shops, parking, or cinemas.';
  }
  return `${busy.name} is busiest at ${busy.capacity}% and ${quiet.name} is quietest at ${quiet.capacity}%. Ask me about a specific area for details.`;
}
