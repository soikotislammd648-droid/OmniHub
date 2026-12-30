// Country, grade and subject selector for OmniHub's Asia-wide learning library.
(() => {
  "use strict";
  document.addEventListener("DOMContentLoaded", () => {
    const country = document.getElementById("learningCountry");
    const level = document.getElementById("learningLevel");
    const subject = document.getElementById("learningSubject");
    const button = document.getElementById("findLearningBooks");
    const results = document.getElementById("learningBookResults");
    if (!country || !level || !subject || !button || !results) return;

    const escapeHtml = (value) => String(value).replace(/[&<>"']/g, char => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    }[char]));

    button.addEventListener("click", () => {
      const selectedCountry = country.value;
      const selectedLevel = level.value;
      const selectedSubject = subject.value;
      const query = [selectedCountry, selectedLevel, selectedSubject === "All subjects" ? "textbooks curriculum" : selectedSubject + " textbook", "official government curriculum textbook PDF"].join(" ");
      const officialSearch = "https://www.google.com/search?q=" + encodeURIComponent(query);
      const isBangladesh = selectedCountry === "Bangladesh";
      const heading = escapeHtml(selectedCountry + " · " + selectedLevel + " · " + selectedSubject);
      const countryCard = isBangladesh
        ? '<article class="card learning-resource"><span class="eyebrow">BANGLADESH · PRIORITY</span><h3>NCTB official textbooks</h3><p>Open the National Curriculum and Textbook Board website. Choose the academic year, class and subject to find the relevant textbook.</p><a class="primary" href="https://www.nctb.gov.bd/" target="_blank" rel="noopener">Open NCTB ↗</a></article>'
        : '<article class="card learning-resource"><span class="eyebrow">COUNTRY CURRICULUM</span><h3>' + escapeHtml(selectedCountry) + ' official textbook sources</h3><p>Find the education ministry or national curriculum authority for ' + escapeHtml(selectedCountry) + '. Check the academic year and language before using a book.</p><a class="primary" href="' + officialSearch + '" target="_blank" rel="noopener">Find official books ↗</a></article>';
      const openStaxCard = '<article class="card learning-resource"><span class="eyebrow">FREE OPEN TEXTBOOKS</span><h3>OpenStax</h3><p>Supplementary open textbooks for selected mathematics, science, computer science, business and higher-education subjects. Not a replacement for the local syllabus.</p><a class="secondary" href="https://openstax.org/subjects" target="_blank" rel="noopener">Browse OpenStax ↗</a></article>';
      const oerCard = '<article class="card learning-resource"><span class="eyebrow">OPEN EDUCATIONAL RESOURCES</span><h3>UNESCO resources</h3><p>Explore open educational resources and learning materials. Review each resource licence and suitability for the selected grade.</p><a class="secondary" href="https://www.unesco.org/en/open-educational-resources" target="_blank" rel="noopener">Explore UNESCO OER ↗</a></article>';
      const searchCard = '<article class="card learning-resource"><span class="eyebrow">TARGETED BOOK SEARCH</span><h3>' + heading + '</h3><p>Search for books matching your selected country, class and subject. Prefer official education ministry or publisher sources.</p><a class="secondary" href="' + officialSearch + '" target="_blank" rel="noopener">Search this syllabus ↗</a></article>';
      results.innerHTML = countryCard + openStaxCard + oerCard + searchCard;
      results.scrollIntoView({behavior:"smooth", block:"nearest"});
    });
  });
})();
