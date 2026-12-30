// النبذة تظهر أول ما ينفتح الموقع، ومرة وحدة في كل زيارة
try { if (sessionStorage.getItem('lt-seen')) document.documentElement.classList.add('seen'); } catch { }
