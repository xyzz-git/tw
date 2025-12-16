chrome.action.onClicked.addListener((tab) => { 
	chrome.scripting.executeScript({ 
		target: { tabId: tab.id }, 
		func: () => {
			javascript:(function() {
				if (window.ScriptManager) {
					console.log("📌 Script Manager już działa.");
					return;
				}
				window.ScriptManager = true;
				
				function getResourceValues() {
					return {
						wood: parseInt(document.getElementById("wood")?.textContent.trim()) || 0,
						stone: parseInt(document.getElementById("stone")?.textContent.trim()) || 0,
						iron: parseInt(document.getElementById("iron")?.textContent.trim()) || 0,
						storage: parseInt(document.getElementById("storage")?.textContent.trim()) || 0,
						pop_current: parseInt(document.getElementById("pop_current_label")?.textContent.trim()) || 0,
						pop_max: parseInt(document.getElementById("pop_max_label")?.textContent.trim()) || 0,
					};
				}

				const scripts = {
					"af": {
						enabled: false,
						run: function() {
							let config = {
								maxWallLevel: 0,
								maxDistance: 20,
								interval: 15,
								unitType: "light"
							};

							function createConfigPanel() {
								let panel = document.createElement("div");
								panel.style.position = "fixed";
								panel.style.top = "50px";
								panel.style.right = "50px";
								panel.style.background = "#1e1e2e";
								panel.style.border = "1px solid #444";
								panel.style.padding = "20px";
								panel.style.borderRadius = "12px";
								panel.style.boxShadow = "0 4px 10px rgba(0,0,0,0.3)";
								panel.style.color = "#fff";
								panel.style.zIndex = "9999";
								panel.style.width = "300px";
								panel.style.fontFamily = "Arial, sans-serif";

								panel.innerHTML = `
									<h3 style="margin-top: 0; text-align: center;">Konfiguracja</h3>
									<label style="display: block; margin-bottom: 10px;">Max poziom muru: 
										<input type="number" id="maxWallLevel" value="${config.maxWallLevel}" 
										style="width: 100%; padding: 8px; border: 1px solid #555; background: #2e2e3e; color: white; border-radius: 6px;">
									</label>
									<label style="display: block; margin-bottom: 10px;">Maks. dystans: 
										<input type="number" id="maxDistance" value="${config.maxDistance}" 
										style="width: 100%; padding: 8px; border: 1px solid #555; background: #2e2e3e; color: white; border-radius: 6px;">
									</label>
									<label style="display: block; margin-bottom: 10px;">Interwał (w minutach): 
										<input type="number" id="interval" value="${config.interval}" 
										style="width: 100%; padding: 8px; border: 1px solid #555; background: #2e2e3e; color: white; border-radius: 6px;">
									</label>
									<label style="display: block; margin-bottom: 10px;">Wybierz jednostkę:
										<select id="unitType" style="width: 100%; padding: 8px; border: 1px solid #555; background: #2e2e3e; color: white; border-radius: 6px;">
											<option value="light" ${config.unitType === "light" ? "selected" : ""}>Light Cavalry</option>
											<option value="spy" ${config.unitType === "spy" ? "selected" : ""}>Spy</option>
											<option value="spear" ${config.unitType === "spear" ? "selected" : ""}>Spearman</option>
											<option value="axe" ${config.unitType === "axe" ? "selected" : ""}>Axeman</option>
										</select>
									</label>
									<button id="startConfig" style="width: 100%; padding: 10px; background: #007BFF; border: none; color: white; font-weight: bold; border-radius: 6px; cursor: pointer;">START</button>
								`;

								document.body.appendChild(panel);

								document.getElementById("startConfig").addEventListener("click", () => {
									config.maxWallLevel = parseInt(document.getElementById("maxWallLevel").value) || 0;
									config.maxDistance = parseInt(document.getElementById("maxDistance").value) || 0;
									config.unitType = document.getElementById("unitType").value;
									config.interval = parseInt(document.getElementById("interval").value) || 0;

									alert("Konfiguracja załadowana! Rozpoczynamy farmienie...");
									startAutoFarm();
								});
							}

							function startAutoFarm() {
								let lastAttack = 0;

								if (!window.location.href.includes("screen=am_farm")) {
									window.location.href = window.location.origin + "/game.php?screen=am_farm";
									return;
								}

								function autoRefresh() {
									let now = Date.now();

									if (now - lastAttack > config.interval * 60 * 1000) {
										console.log("🔄 Odświeżanie strony i wysyłanie ataku...");
										triggerAttack();
									}
									setTimeout(autoRefresh, 5000);
								}

								function triggerAttack() {
									document.querySelectorAll("a.farm_icon_disabled.done").forEach(el => {
										el.classList.remove("farm_icon_disabled", "done");
									});
									
									let attackButton = document.querySelector("#plunder_list a.farm_icon_b");
									if (attackButton) {
										attackButton.click();
										console.log("⚔️ Atak wysłany.");
										lastAttack = Date.now();
									} else {
										console.log("❌ Brak dostępnego przycisku ataku.");
									}
									
									setTimeout(executeNextCommand, 1000);
								}

								function isArmyAvailable() {
									let unitElement = document.querySelector(`.unit-item-${config.unitType}`);
									if (!unitElement) {
										console.log("❌ Nie znaleziono jednostek.");
										return false;
									}
									let units = parseInt(unitElement.textContent.replace(/\D/g, ""), 10) || 0;
									return units > 0;
								}

								function sendAttack(farmIcon) {
									if (!farmIcon.closest("tr")) {
										console.log("❌ Nie znaleziono wiersza tabeli dla farmienia.");
										return;
									}

									let wallLevel = getWallLevel(farmIcon);
									let distance = getDistance(farmIcon);

									if (wallLevel <= config.maxWallLevel && distance <= config.maxDistance) {                
										farmIcon.click();
									}
								}

								function executeNextCommand(index = 0) {
									let farmIcons = document.querySelectorAll("a.farm_icon_a");

									if (!isArmyAvailable()) {
										console.log("⛔ Brak jednostek, zatrzymano farmienie do następnego odświeżenia.");
										return;
									}

									if (index >= farmIcons.length) {
										console.log("✅ Zakończono przetwarzanie ikon farmienia.");
										setTimeout(() => executeNextCommand(0), 60000);
										return;
									}

									let farmIcon = farmIcons[index];
									farmIcon.classList.remove("farm_icon_disabled", "done");
									setTimeout(() => {
										sendAttack(farmIcon);
										executeNextCommand(index + 1);
									}, Math.random() * (750 - 250) + 350);
								}

								function getWallLevel(farmIcon) {
									let wallCell = farmIcon.closest("tr")?.children[6];
									return wallCell ? parseInt(wallCell.textContent.replace(/\D/g, ""), 10) || 0 : 0;
								}

								function getDistance(farmIcon) {
									let distanceCell = farmIcon.closest("tr")?.children[7];
									return distanceCell ? parseFloat(distanceCell.textContent.replace(",", ".")) || 0 : 0;
								}

								console.log("✅ AutoFarm uruchomiony.");
								autoRefresh();
							}

							createConfigPanel();
						}
					},
					"sell": {
						enabled: false,
						run: function() {
							console.log("🚀 Uruchomiono automatyczną sprzedaż surowców...");

							const lastStock = { wood: null, stone: null, iron: null };

							function getResourceValue(resource) {
								return parseInt(document.getElementById(`${resource}`)?.textContent.trim()) || 0;
							}

							function addCheckboxToHeader(resource, id) {
								const headers = document.querySelectorAll("th");
								let headerCell = null;

								headers.forEach(header => {
									if (header.textContent.trim() === resource) {
										headerCell = header;
									}
								});

								if (!headerCell) {
									console.log(`❌ Nie znaleziono nagłówka dla ${resource}`);
									return;
								}

								const checkboxContainer = document.createElement("span");
								checkboxContainer.style.marginLeft = "10px";

								const checkbox = document.createElement("input");
								checkbox.type = "checkbox";
								checkbox.id = `${id}Checkbox`;
								checkbox.checked = false;

								checkboxContainer.appendChild(checkbox);
								headerCell.appendChild(checkboxContainer);
								
								sellResource(resource);
							}

							function checkCheckbox(resource) {
								const checkbox = document.getElementById(`${resource}Checkbox`);
								return checkbox && checkbox.checked;
							}

							function calculateSellAmount(resource) {
								const stockElement = document.querySelector(`#premium_exchange_stock_${resource}`);
								const capacityElement = document.querySelector(`#premium_exchange_capacity_${resource}`);
								const resourceRateElement = document.querySelector(`#premium_exchange_rate_${resource} .premium-exchange-sep`);

								if (!stockElement || !capacityElement || !resourceRateElement) return null;

								const availableStock = parseInt(stockElement.textContent) || 0;
								const capacity = parseInt(capacityElement.textContent) || 0;
								const resourceRate = parseInt(resourceRateElement.textContent.trim()) || 0;
								const ownedResource = getResourceValue(resource);

								if (availableStock >= capacity || ownedResource <= resourceRate) return null;

								return Math.max(capacity-availableStock-1, ownedResource - (resourceRate*2), 1); // Minimalnie 1, aby uniknąć błędów
							}

							function enableAndSetInput(resource) {
								const input = document.querySelector(`input[name="sell_${resource}"]`);
								if (!input || !checkCheckbox(resource)) return null;

								const amountToSell = calculateSellAmount(resource);
								if (!amountToSell) return null;

								input.removeAttribute("disabled");
								input.value = amountToSell;
								input.dispatchEvent(new Event("input", { bubbles: true }));

								return amountToSell;
							}

							function sellResource(resource, retry = 3) {
								if (!checkCheckbox(resource)) return;

								const amount = enableAndSetInput(resource);
								if (!amount) return;

								const sellButton = document.querySelector(".btn-premium-exchange-buy");
								if (sellButton) {
									sellButton.click();
									console.log(`🛒 Próba sprzedaży ${amount}x ${resource}...`);
									setTimeout(() => confirmTransaction(resource, retry), 100);
								}
							}

							function confirmTransaction(resource, retry) {
								const confirmButton = document.querySelector(".confirmation-box-content .btn-confirm-yes");
								if (confirmButton) {
									confirmButton.click();
									console.log(`✅ Sprzedaż ${resource} potwierdzona!`);
								} else if (retry > 0) {
									console.log(`⚠️ Nie udało się sprzedać ${resource}. Ponawianie... (${retry} prób pozostało)`);
									setTimeout(() => sellResource(resource, retry - 1), 500);
								} else {
									console.log(`❌ Nie udało się sprzedać ${resource} po 3 próbach.`);
								}
							}

							function observeStockChanges() {
								const observer = new MutationObserver(() => {
									["wood", "stone", "iron"].forEach(resource => {
										const stockElement = document.querySelector(`#premium_exchange_stock_${resource}`);
										if (!stockElement) return;

										const currentStock = parseInt(stockElement.textContent) || 0;
										if (currentStock !== lastStock[resource]) {
											lastStock[resource] = currentStock;
											console.log(`🔄 Zmieniono stan ${resource}: ${currentStock}`);
											sellResource(resource);
										}
									});
								});

								const stockElements = [
									document.querySelector("#premium_exchange_stock_wood"),
									document.querySelector("#premium_exchange_stock_stone"),
									document.querySelector("#premium_exchange_stock_iron")
								];

								stockElements.forEach(el => {
									if (el) {
										observer.observe(el, { childList: true, subtree: true, characterData: true });
									}
								});
							}

							addCheckboxToHeader("Drewno", "wood");
							addCheckboxToHeader("Glina", "stone");
							addCheckboxToHeader("Żelazo", "iron");

							observeStockChanges();
						}
					},
					"buy": {
						enabled: false,
						run: function() {
							console.log("🚀 Uruchomiono automatyczne kupowanie surowców...");

							const lastStock = { wood: null, stone: null, iron: null };

							function addCheckboxToHeader(resource, id) {
								const headers = document.querySelectorAll('th');
								let headerCell = null;

								headers.forEach(header => {
									if (header.textContent.trim() === resource) {
										headerCell = header;
									}
								});

								if (!headerCell) {
									console.log(`❌ Nie znaleziono nagłówka dla ${resource}`);
									return;
								}

								const checkboxContainer = document.createElement('span');
								checkboxContainer.style.marginLeft = '10px';

								const checkbox = document.createElement('input');
								checkbox.type = 'checkbox';
								checkbox.id = `${id}Checkbox`;
								checkbox.checked = false;

								checkboxContainer.appendChild(checkbox);
								headerCell.appendChild(checkboxContainer);
							}

							function checkCheckbox(resource) {
								const checkbox = document.getElementById(`${resource}Checkbox`);
								return checkbox && checkbox.checked;
							}

							function resetInputs() {
								["wood", "stone", "iron"].forEach(res => {
									const input = document.querySelector(`input[name="buy_${res}"]`);
									if (input) {
										input.value = "";
										input.dispatchEvent(new Event("input", { bubbles: true }));
									}
								});
							}

							function enableAndSetInput(resource) {
								resetInputs();

								const input = document.querySelector(`input[name="buy_${resource}"]`);
								const stockElement = document.querySelector(`#premium_exchange_stock_${resource}`);
								const resourceRateElement = document.querySelector(`#premium_exchange_rate_${resource} .premium-exchange-sep`);

								if (!input || !stockElement || !resourceRateElement) {
									console.log(`❌ Brak elementów dla ${resource}`);
									return null;
								}

								let availableStock = parseInt(stockElement.textContent) || 0;
								let resourceRate = parseInt(resourceRateElement.textContent.trim()) || 0;

								if (availableStock <= resourceRate) return null;

								input.removeAttribute("disabled");
								input.value = availableStock - resourceRate;
								input.dispatchEvent(new Event("input", { bubbles: true }));

								return input.value;
							}

							function buyResource(resource, retry = 3) {
								if (!checkCheckbox(resource)) return;

								const amount = enableAndSetInput(resource);
								if (!amount) return;

								const buyButton = document.querySelector(".btn-premium-exchange-buy");
								if (buyButton) {
									buyButton.click();
									console.log(`🛒 Próba zakupu ${resource}...`);
									setTimeout(() => confirmTransaction(resource, retry), 100);
								}
							}

							function confirmTransaction(resource, retry) {
								const confirmButton = document.querySelector(".confirmation-box-content .btn-confirm-yes");
								if (confirmButton) {
									confirmButton.click();
									console.log(`✅ Zakup ${resource} potwierdzony!`);
								} else if (retry > 0) {
									console.log(`⚠️ Nie udało się kupić ${resource}. Ponawianie... (${retry} prób pozostało)`);
									setTimeout(() => buyResource(resource, retry - 1), 500);
								} else {
									console.log(`❌ Nie udało się kupić ${resource} po 3 próbach.`);
								}
							}

							function observeStockChanges() {
								const observer = new MutationObserver(() => {
									["wood", "stone", "iron"].forEach(resource => {
										const stockElement = document.querySelector(`#premium_exchange_stock_${resource}`);
										if (!stockElement) return;
											const currentStock = parseInt(stockElement.textContent) || 0;
										if (currentStock !== lastStock[resource]) {
											lastStock[resource] = currentStock;
											console.log(`🔄 Zmieniono stan ${resource}: ${currentStock}`);
											buyResource(resource);
										}
									});
								});

								const stockElements = [
									document.querySelector("#premium_exchange_stock_wood"),
									document.querySelector("#premium_exchange_stock_stone"),
									document.querySelector("#premium_exchange_stock_iron")
								];

								stockElements.forEach(el => {
									if (el) {
										observer.observe(el, { childList: true, subtree: true, characterData: true });
									}
								});
							}

							addCheckboxToHeader("Drewno", "wood");
							addCheckboxToHeader("Glina", "stone");
							addCheckboxToHeader("Żelazo", "iron");

							observeStockChanges();
						}
					},
					"scavenge": {
						enabled: false,
						run: function() {
								///////////////////////////////
								// CONFIG PANEL
								///////////////////////////////

								const LEVELS = [
									{ name: "Ambitni amatorzy", weight: 7.5 },
									{ name: "Cierpliwi ciułacze", weight: 3 },
									{ name: "Zawodowi zbieracze", weight: 1.5 },
									{ name: "Specjaliści surowcowi", weight: 1 }
								];

								const UNITS = [
									{ key: "spear", label: "Pikinierzy" },
									{ key: "sword", label: "Miecznicy" },
									{ key: "axe", label: "Topornicy" },
									{ key: "archer", label: "Łucznicy" },
									{ key: "light", label: "Lekka kawaleria" },
									{ key: "marcher", label: "Łucznicy na koniu" },
									{ key: "heavy", label: "Ciężka kawaleria" },
								];

								let running = false;

								function createPanel() {
									if (document.getElementById("scavengePanel")) return;

									const panel = document.createElement("div");
									panel.id = "scavengePanel";
									panel.style.cssText = `
										position: fixed;
										top: 80px;
										right: 20px;
										background: #222;
										color: #fff;
										padding: 12px;
										border-radius: 8px;
										z-index: 99999;
										width: 250px;
										font-size: 14px;
									`;

									panel.innerHTML = `
										<b>Zbieractwo</b><br><br>

										<div><b>Poziomy:</b></div>
										${LEVELS.map(l =>
											`<label><input type="checkbox" class="lvlChk" data-name="${l.name}" checked> ${l.name}</label><br>`
										).join("")}

										<br><div><b>Jednostki:</b></div>
										${UNITS.map(u =>
											`<label><input type="checkbox" class="unitChk" data-unit="${u.key}" checked> ${u.label}</label><br>`
										).join("")}

										<br>
										<button id="scStart" style="width:100%;margin-bottom:4px;">Start</button>
										<button id="scStop" style="width:100%;">Stop</button>
									`;

									document.body.appendChild(panel);

									document.getElementById("scStart").onclick = () => {
										running = true;
										console.log("Status: START");
									};

									document.getElementById("scStop").onclick = () => {
										running = false;
										console.log("Status: STOP");
									};
								}


								///////////////////////////////
								// HELPERS
								///////////////////////////////
								
								function getUnitCount(unit) {
									let el = document.querySelector(`.units-entry-all.squad-village-required[data-unit="${unit}"]`);
									return el ? parseInt(el.textContent.replace(/\D/g, ""), 10) || 0 : 0;
								}

								function fillUnitInput(unit, count) {
									let container = document.querySelector(".candidate-squad-widget");
									if (!container) return false;

									let input = container.querySelector(`input[name="${unit}"]`);
									if (!input) return false;

									input.value = count;
									input.dispatchEvent(new Event("input", { bubbles: true }));
									input.dispatchEvent(new Event("change", { bubbles: true }));

									return true;
								}
								
								function trySend(levelName) {
									let option = [...document.querySelectorAll(".scavenge-option")]
										.find(el => el.querySelector(".title")?.textContent.includes(levelName));

									if (!option) return false;
									if (!option.querySelector(".action-container")) return false;

									let btn = option.querySelector(".free_send_button");
									if (!btn) return false;

									btn.click();
									console.log("Wysłano:", levelName);
									return true;
								}

								function isReady(selectedLevels) {
									const options = [...document.querySelectorAll(".scavenge-option")];

									return selectedLevels.every(lvl => {
										const opt = options.find(o =>
											o.querySelector(".title").textContent.includes(lvl.name)
										);
										if (!opt) return false;

										return !!opt.querySelector(".action-container");
									});
								}


								///////////////////////////////
								// DISPATCH
								///////////////////////////////

								function dispatch() {
									const selectedLevels = LEVELS.filter(l =>
										document.querySelector(`.lvlChk[data-name="${l.name}"]`).checked
									);

									const selectedUnits = UNITS.filter(u =>
										document.querySelector(`.unitChk[data-unit="${u.key}"]`).checked
									);

									if (selectedLevels.length === 0 || selectedUnits.length === 0) {
										console.log("Nic nie wybrano, przerwano.");
										return;
									}

									if (!isReady(selectedLevels)) {
										console.log("Zbieractwo w trakcie...");
										return;
									}

									// NORMALIZACJA WAG
									const minWeight = Math.min(...selectedLevels.map(l => l.weight));

									const normalized = selectedLevels.map(l => ({
										name: l.name,
										weight: l.weight / minWeight
									}));

									const totalWeight = normalized.reduce((a, b) => a + b.weight, 0);

									// OBLICZANIE PODZIAŁU JEDNOSTEK
									for (let lvl of normalized) {
										for (let u of selectedUnits) {
											const total = getUnitCount(u.key);
											const amount = Math.floor(total * (lvl.weight / totalWeight));

											if (amount > 0) fillUnitInput(u.key, amount);
										}

										trySend(lvl.name);
									}
								}

								///////////////////////////////
								// LOOP
								///////////////////////////////

								createPanel();

								setInterval(() => {
									if (running) dispatch();
								}, 8000);
						}
					},
					"scavenge+": {
						enabled: false,
						run: function () {

							////////////////////////////////////////////////
							// CONFIG
							////////////////////////////////////////////////

							const LEVELS = [
								{ name: "Ambitni amatorzy" },
								{ name: "Cierpliwi ciułacze" },
								{ name: "Zawodowi zbieracze" },
								{ name: "Specjaliści surowcowi" }
							];

							const UNITS = [
								{ key: "spear", label: "Pikinierzy" },
								{ key: "sword", label: "Miecznicy" },
								{ key: "axe", label: "Topornicy" },
								{ key: "archer", label: "Łucznicy" },
								{ key: "light", label: "Lekka kawaleria" },
								{ key: "marcher", label: "Łucznicy na koniu" },
								{ key: "heavy", label: "Ciężka kawaleria" }
							];

							let running = false;
							let planSend = {};
							let activeLevels = [];

							////////////////////////////////////////////////
							// UI
							////////////////////////////////////////////////

							function createPanel() {
								if (document.getElementById("scavengePanel")) return;

								const panel = document.createElement("div");
								panel.id = "scavengePanel";
								panel.style.cssText = `
									position: fixed;
									top: 80px;
									right: 20px;
									background: #222;
									color: #fff;
									padding: 12px;
									border-radius: 8px;
									z-index: 99999;
									width: 270px;
									font-size: 14px;
								`;

								panel.innerHTML = `
									<b>Zbieractwo</b><br><br>

									<b>Poziomy:</b><br>
									${LEVELS.map(l => `
										<label>
											<input type="checkbox" class="lvlChk" data-name="${l.name}" checked>
											${l.name}
										</label><br>`
									).join("")}

									<br><b>Jednostki:</b><br>
									${UNITS.map(u => `
										<label>
											<input type="checkbox" class="unitChk" data-unit="${u.key}" checked>
											${u.label}
										</label><br>`
									).join("")}

									<br>
									<div id="scPackage" style="
										background:#111;
										border:1px solid #444;
										padding:6px;
										font-size:12px;
										border-radius:4px;
										margin-bottom:6px;
									">
										Paczka: —
									</div>

									<button id="scStart" style="width:100%;margin-bottom:4px;">START</button>
									<button id="scStop" style="width:100%;">STOP</button>
									<button id="scAdjust" style="width:100%;margin-top:4px;background:#444;color:#fff;">ADJUST</button>
								`;

								document.body.appendChild(panel);

								document.getElementById("scStart").onclick = () => {
									if (!buildSendPlan()) return;
									renderPackage(); // NEW
									running = true;
									console.log("🟢 SCAVENGE START", planSend);
								};

								document.getElementById("scStop").onclick = () => {
									running = false;
									console.log("🔴 SCAVENGE STOP");
								};
								
								document.getElementById("scAdjust").onclick = () => {
									adjustSendPlan();
								};
							}

							////////////////////////////////////////////////
							// HELPERS
							////////////////////////////////////////////////

							function getUnitCount(unit) {
								const el = document.querySelector(
									`.units-entry-all.squad-village-required[data-unit="${unit}"]`
								);
								return el ? parseInt(el.textContent.replace(/\D/g, ""), 10) || 0 : 0;
							}

							function fillUnitInput(unit, count) {
								const container = document.querySelector(".candidate-squad-widget");
								if (!container) return false;

								const input = container.querySelector(`input[name="${unit}"]`);
								if (!input) return false;

								input.value = count;
								input.dispatchEvent(new Event("input", { bubbles: true }));
								input.dispatchEvent(new Event("change", { bubbles: true }));
								return true;
							}

							////////////////////////////////////////////////
							// BUILD PLAN (ON START)
							////////////////////////////////////////////////

							function buildSendPlan() {
								planSend = {};

								activeLevels = LEVELS
									.filter(l => document.querySelector(`.lvlChk[data-name="${l.name}"]`)?.checked)
									.map(l => l.name);

								if (!activeLevels.length) {
									alert("Nie wybrano poziomów");
									return false;
								}

								const selectedUnits = UNITS.filter(u =>
									document.querySelector(`.unitChk[data-unit="${u.key}"]`)?.checked
								);

								if (!selectedUnits.length) {
									alert("Nie wybrano jednostek");
									return false;
								}

								for (const u of selectedUnits) {
									const total = getUnitCount(u.key);
									const perLevel = Math.floor(total / activeLevels.length);
									if (perLevel > 0) planSend[u.key] = perLevel;
								}

								if (!Object.keys(planSend).length) {
									alert("Za mało jednostek");
									return false;
								}

								return true;
							}
							
							////////////////////////////////////////////////
							// ADJUST PLAN  // NEW
							////////////////////////////////////////////////

							function adjustSendPlan() {
								if (!activeLevels.length) {
									alert("Brak aktywnych poziomów");
									return;
								}

								let changed = false;

								const selectedUnits = UNITS.filter(u =>
									document.querySelector(`.unitChk[data-unit="${u.key}"]`)?.checked
								);

								for (const u of selectedUnits) {
									const total = getUnitCount(u.key);
									const alreadyPlanned = (planSend[u.key] || 0) * activeLevels.length;
									const remaining = total - alreadyPlanned;

									if (remaining >= activeLevels.length) {
										const perLevelAdd = Math.floor(remaining / activeLevels.length);
										if (perLevelAdd > 0) {
											if (!planSend[u.key]) planSend[u.key] = 0;
											planSend[u.key] += perLevelAdd;
											changed = true;

											console.log(
												`➕ ADJUST ${u.key}: +${perLevelAdd} na poziom (reszta ${remaining})`
											);
										}
									}
								}

								if (changed) {
									renderPackage();
									console.log("🔧 Paczka zaktualizowana:", planSend);
								} else {
									console.log("ℹ️ ADJUST: brak nadwyżek");
								}
							}

							////////////////////////////////////////////////
							// PACKAGE INFO  // NEW
							////////////////////////////////////////////////

							function renderPackage() {
								const box = document.getElementById("scPackage");
								if (!box) return;

								let total = 0;
								let lines = [];

								for (const [unit, amount] of Object.entries(planSend)) {
									total += amount;
									lines.push(`${unit}: ${amount}`);
								}

								box.innerHTML = `
									<b>Paczka (${total} jednostek)</b><br>
									${lines.join("<br>")}
								`;
							}

							////////////////////////////////////////////////
							// FREE LEVELS
							////////////////////////////////////////////////

							function getFreeLevels() {
								return [...document.querySelectorAll(".scavenge-option")]
									.filter(opt => {
										const name = opt.querySelector(".title")?.textContent || "";
										return activeLevels.some(l => name.includes(l)) &&
											opt.querySelector(".free_send_button");
									});
							}

							////////////////////////////////////////////////
							// DISPATCH
							////////////////////////////////////////////////

							function dispatch() {
								if (!running) return;

								const freeLevels = getFreeLevels();
								if (!freeLevels.length) return;

								for (const level of freeLevels) {
									document
										.querySelectorAll(".candidate-squad-widget input[type='text']")
										.forEach(i => i.value = "");

									for (const [unit, amount] of Object.entries(planSend)) {
										fillUnitInput(unit, amount);
									}

									level.querySelector(".free_send_button")?.click();

									console.log("🚀 Wysłano paczkę:", planSend);
								}
							}

							////////////////////////////////////////////////
							// LOOP
							////////////////////////////////////////////////

							createPanel();

							setInterval(() => {
								if (running) dispatch();
							}, 10000);
						}
					},
					"builder": {
						enabled: false,
						run: function () {
							if (window.Ratusz) return;
							window.Ratusz = true;

							/* ========== CONFIG ========== */
							const BUILDINGS = {
								main: "Ratusz",
								barracks: "Koszary",
								stable: "Stajnia",
								watchtower: "Wieża strażnicza",
								smith: "Kuźnia",
								place: "Plac",
								statue: "Piedestał",
								market: "Rynek",
								wood: "Tartak",
								stone: "Cegielnia",
								iron: "Huta żelaza",
								farm: "Zagroda",
								storage: "Spichlerz",
								hide: "Schowek",
								wall: "Mur"
							};

							/* ========== STORAGE ========== */
							const STORAGE_KEY = "builder_queue";
							let BUILD_QUEUE = loadQueue();

							function saveQueue() {
								localStorage.setItem(STORAGE_KEY, JSON.stringify(BUILD_QUEUE));
							}

							function loadQueue() {
								try {
									return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
								} catch {
									return [];
								}
							}

							/* ========== HELPERS ========== */
							function getCurrentLevel(building) {
								const row = document.querySelector(`#main_buildrow_${building}`);
								if (!row) return null;
								const span = [...row.querySelectorAll("span")]
									.find(s => /Poziom\s*\d+/i.test(s.textContent));
								return span ? parseInt(span.textContent.replace(/\D/g, ""), 10) : null;
							}

							function getBuildButton(building) {
								const row = document.querySelector(`#main_buildrow_${building}`);
								if (!row) return null;
								const btn = row.querySelector(".btn-build");
								if (!btn) return null;
								const style = getComputedStyle(btn);
								if (style.display === "none" || style.visibility === "hidden") return null;
								return btn;
							}

							/* ========== UI ========== */
							let running = false;

							function createUI() {
								if (document.getElementById("autobuilder_panel")) return;

								const panel = document.createElement("div");
								panel.id = "autobuilder_panel";
								panel.style.cssText = `
									position: fixed;
									top: 80px;
									right: 20px;
									width: 320px;
									z-index: 999999;
									background: #fff;
									border: 2px solid #444;
									padding: 10px;
									border-radius: 8px;
									font-size: 13px;
								`;

								panel.innerHTML = `
									<b>Build Manager</b><br><br>

									<select id="ab_building" style="width:100%;margin-bottom:4px;"></select>
									<input id="ab_level" type="number" min="1" placeholder="Poziom" style="width:100%;margin-bottom:6px;">

									<button id="ab_add" style="width:100%;margin-bottom:6px;">Dodaj</button>

									<div style="display:flex; gap:6px; margin-bottom:6px;">
										<button id="ab_start" style="flex:1;background:#28a745;color:#fff;">START</button>
										<button id="ab_stop" style="flex:1;background:#c0392b;color:#fff;">STOP</button>
									</div>

									<hr>
									<div id="ab_list" style="max-height:180px;overflow:auto;"></div>

									<hr>
									<div style="display:flex; gap:6px;">
										<button id="ab_export" style="flex:1;">Export JSON</button>
										<button id="ab_import" style="flex:1;">Import JSON</button>
									</div>
								`;

								const fileInput = document.createElement("input");
								fileInput.type = "file";
								fileInput.accept = "application/json";
								fileInput.style.display = "none";
								panel.appendChild(fileInput);

								document.body.appendChild(panel);

								/* select */
								const select = panel.querySelector("#ab_building");
								Object.entries(BUILDINGS).forEach(([id, name]) => {
									const opt = document.createElement("option");
									opt.value = id;
									opt.textContent = name;
									select.appendChild(opt);
								});

								/* add */
								panel.querySelector("#ab_add").onclick = () => {
									const b = select.value;
									const lvl = parseInt(panel.querySelector("#ab_level").value, 10);
									if (!b || !lvl) return alert("Złe dane");
									BUILD_QUEUE.push({ building: b, level: lvl });
									saveQueue();
									render();
								};

								/* start / stop */
								panel.querySelector("#ab_start").onclick = () => {
									running = true;
									main();
								};
								panel.querySelector("#ab_stop").onclick = () => running = false;

								/* export */
								panel.querySelector("#ab_export").onclick = () => {
									const blob = new Blob(
										[JSON.stringify(BUILD_QUEUE, null, 2)],
										{ type: "application/json" }
									);
									const a = document.createElement("a");
									a.href = URL.createObjectURL(blob);
									a.download = "builder_queue.json";
									a.click();
								};

								/* import */
								panel.querySelector("#ab_import").onclick = () => fileInput.click();
								fileInput.onchange = e => {
									const file = e.target.files[0];
									if (!file) return;
									const reader = new FileReader();
									reader.onload = ev => {
										try {
											BUILD_QUEUE = JSON.parse(ev.target.result);
											saveQueue();
											render();
										} catch {
											alert("Nieprawidłowy JSON");
										}
									};
									reader.readAsText(file);
								};

								render();
							}

							function render() {
								const box = document.getElementById("ab_list");
								if (!box) return;
								box.innerHTML = BUILD_QUEUE.length
									? BUILD_QUEUE.map((q, i) =>
										`${i + 1}. ${BUILDINGS[q.building]} → lvl ${q.level}`
									).join("<br>")
									: "<i>pusto</i>";
							}

							/* ========== REWARD ========== */
							function claimReward() {
								const quest = document.querySelector(".quest");
								if (!quest) return;

								quest.click();
								setTimeout(() => {
									document.querySelector('.tab-link[data-tab="reward-tab"]')?.click();
									setTimeout(() => {
										document.querySelector(".reward-system-claim-button")?.click();
									}, 200);
								}, 400);
							}

							/* ========== MAIN LOOP ========== */
							function main() {
								if (!running) return;

								if (!BUILD_QUEUE.length) {
									setTimeout(main, 2000);
									return;
								}

								const item = BUILD_QUEUE[0];
								const current = getCurrentLevel(item.building);

								if (current !== null && current >= item.level) {
									BUILD_QUEUE.shift();
									saveQueue();
									render();
									setTimeout(main, 1000);
									return;
								}

								if (document.querySelectorAll("#buildqueue .btn-cancel").length > 0) {
									setTimeout(main, 1500);
									return;
								}

								const btn = getBuildButton(item.building);

								if (!btn) {
									claimReward();
									setTimeout(main, 2000);
									return;
								}

								btn.click();
								setTimeout(main, 1200);
							}

							createUI();
						}
					},
					"recruit": {
						enabled: false,
						run: function() {
							const units = {
								spear: { wood: 50, stone: 30, iron: 10, pop: 1 },
								axe: { wood: 60, stone: 30, iron: 40, pop: 1 },
								light: { wood: 125, stone: 100, iron: 250, pop: 4 },
								sword: { wood: 30, stone: 30, iron: 70, pop: 1 },
								spy: { wood: 50, stone: 50, iron: 20, pop: 2 },
								ram: { wood: 300, stone: 200, iron: 200, pop: 5 },
								marcher: { wood: 250, stone: 100, iron: 150, pop: 5 },
							};

							let limitValue = 0;
							const count = 1;

							function getTotalUnitCount(unit) {
								let row = document.querySelector(`a.unit_link[data-unit="${unit}"]`)?.closest("tr");
								if (!row) return 0;

								let td = row.querySelector("td:nth-child(3)");
								if (!td) return 0;

								let text = td.textContent.trim();
								let parts = text.split("/");

								if (parts.length < 2) return 0;
								return parseInt(parts[1].replace(/\D/g, ""), 10) || 0;
							}

							function addUnit() {
								let queue = document.querySelectorAll(".trainqueue_wrap .btn-cancel").length || 0;
								if (queue >= 5) return;

								const btn = document.querySelector(".btn-recruit");
								if (btn) btn.click();
							}

							function recruit(unit) {
								console.log("Rekrutacja...");

								let total = getTotalUnitCount(unit) + 4;
								if (limitValue > 0 && total >= limitValue) {
									console.log(`Limit osiągnięty (${total} >= ${limitValue}). Stop.`);
									return;
								}

								let resources = getResourceValues();

								if (
									units[unit].wood * count > resources.wood ||
									units[unit].stone * count > resources.stone ||
									units[unit].iron * count > resources.iron ||
									units[unit].pop * count > (resources.pop_max - resources.pop_current)
								) {
									setTimeout(() => recruit(unit), 1000);
									return;
								}

								const input = document.querySelector(`input[name="${unit}"]`);
								if (!input) {
									console.log("Nie znaleziono pola rekrutacji!");
									setTimeout(() => recruit(unit), 1000);
									return;
								}

								input.value = count;
								input.dispatchEvent(new Event("input", { bubbles: true }));

								const btn = document.querySelector(".btn-recruit-disabled");
								if (btn) btn.className = "btn btn-recruit";

								addUnit();
								setTimeout(() => recruit(unit), 1000);
							}

							function createUI() {
								const container = document.createElement("div");
								Object.assign(container.style, {
									position: "fixed",
									top: "20px",
									right: "20px",
									width: "240px",
									background: "rgba(20, 20, 20, 0.90)",
									border: "1px solid #444",
									borderRadius: "10px",
									padding: "12px",
									boxShadow: "0 0 12px rgba(0,0,0,0.6)",
									color: "#f0f0f0",
									fontFamily: "Verdana, sans-serif",
									fontSize: "13px",
									zIndex: "999999",
								});

								// ==== NAGŁÓWEK PANELU ====
								const header = document.createElement("div");
								header.textContent = "Rekrutacja";
								Object.assign(header.style, {
									fontSize: "15px",
									fontWeight: "bold",
									color: "#ffd36b",
									textAlign: "center",
									marginBottom: "10px",
									textShadow: "0 0 4px black",
								});
								container.appendChild(header);

								// === SELECT JEDNOSTKI ===
								const labelUnit = document.createElement("div");
								labelUnit.textContent = "Jednostka:";
								labelUnit.style.marginBottom = "4px";
								container.appendChild(labelUnit);

								const dropdown = document.createElement("select");
								Object.assign(dropdown.style, {
									width: "100%",
									padding: "6px",
									borderRadius: "5px",
									border: "1px solid #666",
									background: "#262626",
									color: "white",
									marginBottom: "10px",
								});
								for (let unit in units) {
									const option = document.createElement("option");
									option.value = unit;
									option.textContent = unit;
									dropdown.appendChild(option);
								}
								container.appendChild(dropdown);

								// === LIMIT JEDNOSTEK ===
								const labelLimit = document.createElement("div");
								labelLimit.textContent = "Limit ogólny:";
								labelLimit.style.marginBottom = "4px";
								container.appendChild(labelLimit);

								const limitInput = document.createElement("input");
								Object.assign(limitInput.style, {
									width: "100%",
									padding: "6px",
									borderRadius: "5px",
									border: "1px solid #666",
									background: "#262626",
									color: "white",
									marginBottom: "12px",
								});
								limitInput.type = "number";
								limitInput.placeholder = "np. 300";

								limitInput.addEventListener("input", () => {
									limitValue = parseInt(limitInput.value, 10) || 0;
								});
								container.appendChild(limitInput);

								// === PRZYCISK START ===
								const startBtn = document.createElement("button");
								startBtn.textContent = "START";
								Object.assign(startBtn.style, {
									width: "100%",
									padding: "10px",
									background: "#4CAF50",
									color: "white",
									border: "none",
									borderRadius: "6px",
									fontWeight: "bold",
									cursor: "pointer",
									boxShadow: "0 0 6px rgba(0,0,0,0.5)",
								});

								startBtn.addEventListener("mouseover", () => {
									startBtn.style.background = "#57d55f";
								});
								startBtn.addEventListener("mouseout", () => {
									startBtn.style.background = "#4CAF50";
								});

								startBtn.addEventListener("click", () => {
									const selectedUnit = dropdown.value;
									recruit(selectedUnit);
								});

								container.appendChild(startBtn);

								document.body.appendChild(container);
							}

							createUI();
						}
					},
					"captcha": {
						enabled: true,
						run: function() {
							console.log("Sprawdzanie CAPTCHA uruchomione!");
							function main() {
								const tab = document.querySelector("#botprotection_quest");
								if (tab) {
									tab.click();
								}
								
								const btn = document.querySelector("#anchor-state #checkbox");
								if (btn) {
									setTimeout(() => {
										btn.click();
									}, 5000);
								}
								
								const btn2 = document.querySelector(".bot-protection-row .btn-default");
								if (btn2) {
									setTimeout(() => {
										btn2.click();
									}, 5000);
								}
								
								setTimeout(main, 1000);
							}
							
							main();
						}
					},
					"training": {
						enabled: false,
						run: function() {
							let selectedRegimen = "0";

							const panel = document.createElement("div");
							panel.style.cssText = `
								position: fixed;
								top: 10px;
								right: 10px;
								width: 200px;
								background: #222;
								color: white;
								padding: 10px;
								border-radius: 8px;
								z-index: 9999;
								font-family: sans-serif;
							`;

							panel.innerHTML = `
								<b>🛡 Knight Trainer</b><br>
								<label>Regimen:
									<input type="text" id="regimenInput" value="${selectedRegimen}" style="width: 50px;">
								</label>
							`;

							document.body.appendChild(panel);

							const input = document.getElementById("regimenInput");
							input.oninput = () => { selectedRegimen = input.value.trim(); };

							function main() {
								const btn = document.querySelector(".knight_actions_container .knight_train_launch");
								if (btn) {
									btn.click();
									setTimeout(() => {
										if (!selectedRegimen) return;
										const btn2 = document.querySelector(`.btn.knight_regimen_confirm[data-regimen="${selectedRegimen}"]`);
										if (btn2) {
											btn2.classList.remove("btn-disabled");
											btn2.click();
										}
									}, 500);
								}
								setTimeout(main, 1000);
							}

							main();
						}
					}
				}
				
				Object.values(scripts).forEach(script => {
					if (script.enabled) script.run();
				});

				const panel = document.createElement("div");
				panel.style.cssText = "position:fixed; top:10px; left:10px; width:200px; background:#222; color:white; padding:10px; border-radius:8px; z-index:9999; font-family:sans-serif;";
				panel.innerHTML = "<b>📜 Script Manager</b><br>";

				Object.keys(scripts).forEach(name => {
					const label = document.createElement("label");
					label.style.display = "block";

					const checkbox = document.createElement("input");
					checkbox.type = "checkbox";
					checkbox.checked = scripts[name].enabled;
					checkbox.onchange = function() {
						scripts[name].enabled = checkbox.checked;

						if (checkbox.checked) {
							scripts[name].run();
						}
					};

					label.appendChild(checkbox);
					label.appendChild(document.createTextNode(" " + name));
					panel.appendChild(label);
				});

				document.body.appendChild(panel);
			})();
		} 
	}); 
});