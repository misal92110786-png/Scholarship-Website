// ===== CENTRAL DATA STORE =====

const Data = {
  opportunities: [],
  categories: [],
  loaded: false,

  async load() {
    if (this.loaded) return true;

    try {
      const [opsRes, catsRes] = await Promise.all([
        fetch('data/opportunities.json'),
        fetch('data/categories.json')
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

  // Get featured opportunities (optionally filtered by studyLevel)
  getFeatured(limit = 6, level = '') {
    let list = this.opportunities.filter(o => o.featured === true);
    if (level) {
      list = list.filter(o =>
        (o.studyLevel || '').toLowerCase().includes(level.toLowerCase())
      );
    }
    return list
      .sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded))
      .slice(0, limit);
  },

  // Get latest opportunities sorted by dateAdded (optionally filtered by studyLevel)
  getLatest(limit = 6, level = '') {
    let list = [...this.opportunities];
    if (level) {
      list = list.filter(o =>
        (o.studyLevel || '').toLowerCase().includes(level.toLowerCase())
      );
    }
    return list
      .sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded))
      .slice(0, limit);
  },

  // Get opportunities by category slug
  getByCategory(slug, level = '') {
    let list = this.opportunities.filter(o => o.category === slug);
    if (level) {
      list = list.filter(o =>
        (o.studyLevel || '').toLowerCase().includes(level.toLowerCase())
      );
    }
    return list;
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

    return {
      total,
      countries,
      funded
    };
  }
};