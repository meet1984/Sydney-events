// scrapers/eventbriteScraper.js
// Scrapes publicly available Eventbrite Sydney event listings.
// Uses Cheerio for speed. Puppeteer version available for JS-rendered pages.

const axios = require('axios');
const cheerio = require('cheerio');

const EVENTBRITE_URL = 'https://www.eventbrite.com.au/d/australia--sydney/events/';

const normalizeEvent = (raw) => ({
  title: raw.title?.trim() || 'Untitled Event',
  dateTimeRaw: raw.dateRaw || '',
  dateTime: parseDate(raw.dateRaw),
  venueName: raw.venue?.trim() || '',
  address: raw.address?.trim() || 'Sydney, NSW',
  city: 'Sydney',
  description: raw.description?.trim() || '',
  category: raw.category?.trim() || 'General',
  tags: raw.tags || [],
  imageUrl: raw.imageUrl || '',
  sourceWebsite: 'eventbrite.com.au',
  originalUrl: raw.url || '',
});

const parseDate = (dateStr) => {
  if (!dateStr) return null;
  try {
    const parsed = new Date(dateStr);
    return isNaN(parsed.getTime()) ? null : parsed;
  } catch {
    return null;
  }
};

const scrape = async () => {
  try {
    const { data: html } = await axios.get(EVENTBRITE_URL, {
      timeout: 15000,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; SydneyEventBot/1.0; +https://sydneyevents.app)',
        Accept: 'text/html,application/xhtml+xml',
      },
    });

    const $ = cheerio.load(html);
    const events = [];

    // Eventbrite uses data attributes and structured markup
    $('[data-testid="event-card"], .eds-event-card, article.search-event-card-wrapper').each(
      (i, el) => {
        const $el = $(el);

        const title = $el.find('h2, h3, [data-testid="event-card-title"]').first().text().trim();
        const url = $el.find('a').first().attr('href') || '';
        const imageUrl = $el.find('img').first().attr('src') || '';
        const dateRaw = $el.find('time, .eds-event-card-content__primary-content time').text().trim();
        const venue = $el.find('[data-testid="event-card-venue"], .card-text--truncated__one').text().trim();
        const category = $el.find('.eds-label, .event-card__category').text().trim();

        if (!title || !url) return;

        events.push(
          normalizeEvent({
            title,
            dateRaw,
            venue,
            description: '',
            category,
            tags: [category.toLowerCase()].filter(Boolean),
            imageUrl,
            url: url.startsWith('http') ? url : `https://www.eventbrite.com.au${url}`,
          })
        );
      }
    );

    if (events.length === 0) {
      console.warn('  ⚠️  eventbriteScraper: No events found - returning demo data');
      return getDemoEvents();
    }

    return events;
  } catch (error) {
    console.error('eventbriteScraper error:', error.message);
    return getDemoEvents();
  }
};

const getDemoEvents = () => {
  const demoData = [
    {
      title: 'Sydney Tech Meetup - AI & Machine Learning',
      dateRaw: 'Thursday 22 May 2025, 6:30pm',
      venue: 'Fishburners',
      address: '11 York St, Sydney NSW 2000',
      description:
        'Monthly tech meetup bringing together AI enthusiasts, developers, and researchers for talks, demos, and networking.',
      category: 'Technology',
      tags: ['tech', 'AI', 'networking', 'indoor'],
      imageUrl: 'https://picsum.photos/seed/tech/800/400',
      url: 'https://www.eventbrite.com.au/e/sydney-tech-meetup-ai',
    },
    {
      title: 'Yoga in the Park - Centennial Parklands',
      dateRaw: 'Sunday 25 May 2025, 8:00am',
      venue: 'Centennial Park',
      address: 'Grand Drive, Centennial Park NSW 2021',
      description:
        'Start your Sunday with a free yoga session in the beautiful Centennial Parklands. All levels welcome. Bring your own mat.',
      category: 'Health & Wellness',
      tags: ['yoga', 'outdoor', 'free', 'fitness'],
      imageUrl: 'https://picsum.photos/seed/yoga/800/400',
      url: 'https://www.eventbrite.com.au/e/yoga-in-the-park-centennial',
    },
    {
      title: "Taste of Sydney - Chef's Masterclass",
      dateRaw: 'Saturday 7 June 2025, 11:00am',
      venue: 'Royal Botanic Garden',
      address: 'Mrs Macquaries Rd, Sydney NSW 2000',
      description:
        'Learn from top Sydney chefs in an intimate masterclass setting. Tickets include tastings, wine pairing, and a recipe booklet.',
      category: 'Food & Drink',
      tags: ['food', 'cooking', 'masterclass', 'indoor'],
      imageUrl: 'https://picsum.photos/seed/food/800/400',
      url: 'https://www.eventbrite.com.au/e/taste-of-sydney-masterclass',
    },
    {
      title: 'Sydney Stand-Up Comedy Night',
      dateRaw: 'Friday 30 May 2025, 8:00pm',
      venue: 'The Factory Theatre',
      address: '105 Victoria Rd, Marrickville NSW 2204',
      description:
        'A night of laughs with some of Sydney\'s best up-and-coming comedians. Bar available. 18+ only.',
      category: 'Comedy',
      tags: ['comedy', 'nightlife', 'indoor', '18+'],
      imageUrl: 'https://picsum.photos/seed/comedy/800/400',
      url: 'https://www.eventbrite.com.au/e/sydney-standup-comedy',
    },
  ];

  return demoData.map(normalizeEvent);
};

module.exports = {
  name: 'eventbriteScraper',
  sourceWebsite: 'eventbrite.com.au',
  scrape,
};
