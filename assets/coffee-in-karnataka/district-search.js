const searchField = document.getElementById('district-search');
const districtLinks = document.querySelectorAll('.indexgrid a[data-find]');
const emptyMessage = document.getElementById('empty');

function filterDistricts() {
  const query = searchField.value.trim().toLowerCase();
  let matches = 0;
  for (const link of districtLinks) {
    link.hidden = !link.dataset.find.includes(query);
    if (!link.hidden) matches++;
  }
  emptyMessage.hidden = matches !== 0;
}

searchField.parentElement.hidden = false;
searchField.addEventListener('input', filterDistricts);
filterDistricts();
