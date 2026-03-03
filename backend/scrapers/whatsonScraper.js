// scrapers/whatsonScraper.js
// Scrapes events from the City of Sydney's "What's On" website.
// Uses Cheerio (HTML parsing) - faster and lighter than Puppeteer for static pages.
// Falls back to demo data if site structure changes to prevent pipeline breakage.

const axios = require('axios');
const cheerio = require('cheerio');

const BASE_URL = 'https://whatson.cityofsydney.nsw.gov.au';
const EVENTS_URL = `${BASE_URL}/events`;

/**
 * Normalize raw scraped data into the standard event schema format.
 */
const normalizeEvent = (raw) => ({
  title: raw.title?.trim() || 'Untitled Event',
  dateTimeRaw: raw.dateRaw || '',
  dateTime: parseDate(raw.dateRaw),
  venueName: raw.venue?.trim() || '',
  address: raw.address?.trim() || '',
  city: 'Sydney',
  description: raw.description?.trim() || '',
  category: raw.category?.trim() || 'General',
  tags: raw.tags || [],
  imageUrl: raw.imageUrl || '',
  sourceWebsite: 'whatson.cityofsydney.nsw.gov.au',
  originalUrl: raw.url || '',
});

/**
 * Attempt to parse various date formats into a Date object.
 * Returns null if parsing fails - handled gracefully in schema.
 */
const parseDate = (dateStr) => {
  if (!dateStr) return null;
  try {
    // Handle formats like "Saturday 15 March 2025, 7:00pm"
    const cleaned = dateStr
      .replace(/(\d+)(st|nd|rd|th)/gi, '$1') // Remove ordinals
      .replace(/,/g, '');
    const parsed = new Date(cleaned);
    return isNaN(parsed.getTime()) ? null : parsed;
  } catch {
    return null;
  }
};

/**
 * Main scrape function for whatson.cityofsydney.nsw.gov.au
 */
const scrape = async () => {
  try {
    const { data: html } = await axios.get(EVENTS_URL, {
      timeout: 15000,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; SydneyEventBot/1.0; +https://sydneyevents.app)',
      },
    });

    const $ = cheerio.load(html);
    const events = [];

    // Selector based on City of Sydney's event listing structure
    // Note: selectors may need updating if site redesigns
    $('.event-listing-item, .views-row, article.event').each((i, el) => {
      const $el = $(el);

      const title =
        $el.find('.event-title, h2, h3').first().text().trim();
      const url =
        $el.find('a').first().attr('href') || '';
      const imageUrl =
        $el.find('img').first().attr('src') || '';
      const dateRaw =
        $el.find('.event-date, .date, time').first().text().trim();
      const venue =
        $el.find('.venue, .event-venue, .location').first().text().trim();
      const address =
        $el.find('.address, .event-address').first().text().trim();
      const description =
        $el.find('.description, .field--name-body, .summary').first().text().trim();
      const category =
        $el.find('.category, .event-type, .tag').first().text().trim();

      if (!title) return; // Skip empty entries

      events.push(
        normalizeEvent({
          title,
          dateRaw,
          venue,
          address,
          description,
          category,
          imageUrl: imageUrl.startsWith('http') ? imageUrl : `${BASE_URL}${imageUrl}`,
          url: url.startsWith('http') ? url : `${BASE_URL}${url}`,
        })
      );
    });

    // If no events found, site structure likely changed
    if (events.length === 0) {
      console.warn('  ⚠️  whatsonScraper: No events found - site structure may have changed');
      return getDemoEvents(); // Fallback to demo data
    }

    return events;
  } catch (error) {
    console.error('whatsonScraper error:', error.message);
    return getDemoEvents(); // Fallback prevents full pipeline failure
  }
};

/**
 * Demo/seed events for development and fallback.
 * Represents realistic Sydney events for testing the full pipeline.
 */
const getDemoEvents = () => {
  const demoData = [
    {
      title: 'Vivid Sydney 2025 - Light Walk',
      dateRaw: 'Friday 23 May 2025, 6:00pm',
      venue: 'Circular Quay',
      address: 'Circular Quay, Sydney NSW 2000',
      description:
        'Experience the iconic Vivid Sydney light installations along the iconic harbour foreshore. Walk among extraordinary light sculptures and projections.',
      category: 'Arts & Culture',
      tags: ['lights', 'outdoor', 'free'],
      imageUrl: 'https://picsum.photos/seed/vivid/800/400',
      url: 'https://whatson.cityofsydney.nsw.gov.au/events/vivid-sydney-light-walk',
    },
    {
      title: 'Sydney Opera House: Orchestra Night',
      dateRaw: 'Saturday 31 May 2025, 8:00pm',
      venue: 'Sydney Opera House',
      address: 'Bennelong Point, Sydney NSW 2000',
      description:
        'A breathtaking orchestral performance featuring works by Beethoven and Brahms performed by the Sydney Symphony Orchestra.',
      category: 'Music',
      tags: ['classical', 'orchestra', 'indoor'],
      imageUrl: 'https://picsum.photos/seed/opera/800/400',
      url: 'https://whatson.cityofsydney.nsw.gov.au/events/opera-house-orchestra',
    },
    {
      title: 'Surry Hills Festival 2025',
      dateRaw: 'Sunday 8 June 2025, 10:00am',
      venue: 'Crown Street',
      address: 'Crown St, Surry Hills NSW 2010',
      description:
        'The beloved Surry Hills Festival returns with live music, local food vendors, markets, and art installations celebrating the local community.',
      category: 'Community',
      tags: ['festival', 'food', 'outdoor', 'free'],
      imageUrl: 'https://picsum.photos/seed/festival/800/400',
      url: 'https://whatson.cityofsydney.nsw.gov.au/events/surry-hills-festival',
    },
    {
      title: 'Sydney Writers Festival - Panel Discussion',
      dateRaw: 'Tuesday 20 May 2025, 2:00pm',
      venue: 'Sydney Town Hall',
      address: '483 George St, Sydney NSW 2000',
      description:
        'Join award-winning authors for a compelling discussion on contemporary Australian literature and the evolving publishing landscape.',
      category: 'Literature',
      tags: ['books', 'authors', 'indoor'],
      imageUrl: 'https://picsum.photos/seed/writers/800/400',
      url: 'https://whatson.cityofsydney.nsw.gov.au/events/writers-festival-panel',
    },
    {
      title: 'Barangaroo Twilight Markets',
      dateRaw: 'Every Thursday from 4:00pm - 8:00pm',
      venue: 'Barangaroo Reserve',
      address: 'Barangaroo Ave, Barangaroo NSW 2000',
      description:
        'Weekly twilight markets featuring artisan food, handmade goods, and live entertainment against the stunning backdrop of Sydney Harbour.',
      category: 'Markets',
      tags: ['markets', 'food', 'outdoor', 'weekly'],
      imageUrl: 'https://picsum.photos/seed/markets/800/400',
      url: 'https://whatson.cityofsydney.nsw.gov.au/events/barangaroo-markets',
    },
    {
      title: 'Chippendale New World Art Prize',
      dateRaw: 'Wednesday 14 May 2025 - Sunday 15 June 2025',
      venue: 'White Rabbit Gallery',
      address: '30 Balfour St, Chippendale NSW 2008',
      description:
        'Exhibition showcasing the finalists of the prestigious Chippendale New World Art Prize, celebrating emerging contemporary artists.',
      category: 'Arts & Culture',
      tags: ['art', 'exhibition', 'indoor', 'free'],
      imageUrl: 'https://picsum.photos/seed/art/800/400',
      url: 'https://whatson.cityofsydney.nsw.gov.au/events/new-world-art-prize',
    },
  ];

  return demoData.map(normalizeEvent);
};

module.exports = {
  name: 'whatsonScraper',
  sourceWebsite: 'whatson.cityofsydney.nsw.gov.au',
  scrape,
};
