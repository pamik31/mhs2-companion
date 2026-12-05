
function exportDatabase() {
  const blob = new Blob(
    [JSON.stringify(db, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download = "mhs2-database.json";
  a.click();

  URL.revokeObjectURL(url);
}

function importDatabase(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      try {
        const imported = JSON.parse(reader.result);

        const categories = [
          "monsties",
          "monsters",
          "genes",
          "eggs",
          "weapons",
          "armor",
          "items"
        ];

        for (const category of categories) {
          if (!Array.isArray(imported[category])) {
            throw new Error(
              `Invalid category: ${category}`
            );
          }
        }

        db = imported;
        render();

        resolve(true);
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = reject;
    reader.readAsText(file);
  });
}
