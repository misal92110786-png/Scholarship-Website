// ===== CENTRAL DATA STORE =====

// Makes "Master's", "Masters" and "Master" match each other
const normLevel = s => (s || '').toLowerCase().replace(/['’]/g, '').replace('masters', 'master');

const Data = {
  opportunities: [],
  categories: [],
  loaded: false,

  async load() {
    if (this.loaded) return true;

    try {
      const [opsRes, catsRes] = await Promise.all([
        fetch('/data/opportunities.json'),
        fetch('/data/categories.json')
      ]);

      if (!opsRes.ok || !catsRes.ok) {
        throw new Error('Failed to fetch JSON data files');
      }

      const opsData = await opsRes.json();
      const catsData = await catsRes.json();

      this.opportunities = Array.isArray(opsData) ? opsData : [];
      this.categories = Array.isArray(catsData) ? catsData : [];
      this.loaded = true;
      return true;
    } catch (err) {
      console.error('Data.load() error:', err);
      return false;
    }
  },

  // Lookup single opportunity by ID (handles string or number IDs)
  getById(id) {
    return this.opportunities.find(o => String(o.id) === String(id)) || null;
  },

  // Filter a list by study level (returns the whole list if no level given)
  filterByLevel(list, level) {
    if (!level) return list;
    return list.filter(o => normLevel(o.studyLevel).includes(normLevel(level)));
  },

  // Get featured opportunities (optionally filtered by studyLevel)
  getFeatured(limit = 6, level = '') {
    const list = this.opportunities.filter(o => o.featured === true);
    return this.filterByLevel(list, level)
      .sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded))
      .slice(0, limit);
  },

  // Get latest opportunities sorted by dateAdded (optionally filtered by studyLevel)
  getLatest(limit = 6, level = '') {
    return this.filterByLevel([...this.opportunities], level)
      .sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded))
      .slice(0, limit);
  },

  // Get opportunities by category slug
  getByCategory(slug, level = '') {
    const list = this.opportunities.filter(o => o.category === slug);
    return this.filterByLevel(list, level);
  },

  // Compute homepage hero statistics
  getStats() {
    const total = this.opportunities.length;
    const countries = new Set(
      this.opportunities
        .map(o => (o.country || '').trim())
        .filter(c => c && c.toLowerCase() !== 'remote' && c.toLowerCase() !== 'multiple')
    ).size;
    const funded = this.opportunities.filter(
      o => (o.funding || '').toLowerCase() === 'fully-funded'
    ).length;

    return { total, countries, funded };
  }
};