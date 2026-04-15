// LogiChain DApp Logic

const CONTRACT_ABI = [
  "function registerProduct(string memory _name, string memory _description, string memory _initialLocation) public",
  "function transferOwnership(uint256 _id, address _newOwner, string memory _location) public",
  "function updateStatus(uint256 _id, string memory _location, uint8 _newStatus, string memory _note) public",
  "function verifyProduct(uint256 _id) public view returns (bool, string memory, address, uint8)",
  "function getHistory(uint256 _id) public view returns (tuple(address from, address to, string location, string statusNote, uint256 timestamp, uint8 status)[])",
  "function nextProductId() public view returns (uint256)",
  "function products(uint256) public view returns (uint256 id, string name, string description, address currentOwner, address producer, uint256 createdAt, uint8 currentStatus, bool isAuthentic, uint256 movementCount)"
];

const STATUS_MAP = ["Ishlab chiqarildi", "Tranzitda", "Yetkazildi", "Bekor qilindi"];

let provider, signer, contract, userAddress;
let contractAddress = localStorage.getItem('logichain_contract') || "";

window.onload = () => {
    if (window.ethereum) {
        document.getElementById('connectBtn').addEventListener('click', connectWallet);
    }
};

async function connectWallet() {
    try {
        await window.ethereum.request({ method: 'eth_requestAccounts' });
        provider = new ethers.providers.Web3Provider(window.ethereum);
        signer = provider.getSigner();
        userAddress = await signer.getAddress();
        document.getElementById('connectBtn').textContent = shortAddr(userAddress);
        if (contractAddress) initContract();
        showToast("Hamyon ulandi!");
    } catch (err) { showToast("Xatolik: " + err.message); }
}

function initContract() {
    contract = new ethers.Contract(contractAddress, CONTRACT_ABI, signer);
}

function showPage(id) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-link').forEach(n => n.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    event.target.classList.add('active');
}

// 1. Register Product
async function registerProduct() {
    if (!contract) return showToast("Hamyonni ulash lozim!");
    const name = document.getElementById('prodName').value;
    const desc = document.getElementById('prodDesc').value;
    const loc = document.getElementById('originLoc').value;

    try {
        const tx = await contract.registerProduct(name, desc, loc);
        showToast("Mahsulot ro'yxatga olinmoqda...");
        await tx.wait();
        showToast("Mahsulot muvaffaqiyatli kiritildi!");
    } catch (err) { showToast(err.message); }
}

// 2. Transfer Ownership
async function transferOwnership() {
    if (!contract) return;
    const id = document.getElementById('transferId').value;
    const newOwner = document.getElementById('newOwnerAddr').value;
    const loc = document.getElementById('transferLoc').value;

    try {
        const tx = await contract.transferOwnership(id, newOwner, loc);
        showToast("Egalik huquqi o'tkazilmoqda...");
        await tx.wait();
        showToast("Transfer muvaffaqiyatli yakunlandi!");
    } catch (err) { showToast(err.message); }
}

// 3. Update Status
async function updateStatus() {
    if (!contract) return;
    const id = document.getElementById('updateId').value;
    const loc = document.getElementById('updateLoc').value;
    const status = document.getElementById('updateStatus').value;
    const note = document.getElementById('updateNote').value;

    try {
        const tx = await contract.updateStatus(id, loc, parseInt(status), note);
        showToast("Holat yangilanmoqda...");
        await tx.wait();
        showToast("Holat muvaffaqiyatli yangilandi!");
    } catch (err) { showToast(err.message); }
}

// 4. Load History (Timeline)
async function loadHistory() {
    if (!contract) return;
    const id = document.getElementById('auditId').value;
    const historyView = document.getElementById('historyView');

    try {
        const movs = await contract.getHistory(id);
        if (movs.length === 0) {
            historyView.innerHTML = "<p>Tarix topilmadi.</p>";
            return;
        }

        historyView.innerHTML = movs.map(m => `
            <div class="timeline-item ${m.status === 2 ? 'delivered' : ''}">
                <div class="timeline-dot"></div>
                <div class="time-box">
                    <div class="time-header">
                        <span class="time-status">${STATUS_MAP[m.status]}</span>
                        <span class="time-date">${new Date(m.timestamp.toNumber()*1000).toLocaleString()}</span>
                    </div>
                    <div class="time-loc">📍 ${m.location}</div>
                    <p style="font-size: 0.85rem; color: var(--text-dim);">${m.statusNote}</p>
                    <div style="margin-top: 10px; font-size: 0.7rem; font-family: monospace; color: #444;">
                        FROM: ${shortAddr(m.from)} → TO: ${shortAddr(m.to)}
                    </div>
                </div>
            </div>
        `).reverse().join('');
    } catch (err) { showToast(err.message); }
}

// 5. Verify Product
async function verifyProduct() {
    if (!contract) return;
    const id = document.getElementById('verifyProdId').value;
    const resDiv = document.getElementById('verifyResult');

    try {
        const [isAuth, name, producer, status] = await contract.verifyProduct(id);
        resDiv.style.display = "block";
        if (isAuth) {
            resDiv.innerHTML = `
                <div style="border: 1px solid var(--green); background: rgba(0,255,157,0.05); padding: 20px; border-radius: 12px; text-align: left;">
                    <h4 style="color: var(--green); margin-bottom: 10px;">🛡 HAQIQIY MAHSULOT</h4>
                    <p><b>Nomi:</b> ${name}</p>
                    <p><b>Ishlab chiqaruvchi:</b> ${shortAddr(producer)}</p>
                    <p><b>Holati:</b> ${STATUS_MAP[status]}</p>
                    <p style="margin-top:10px; font-size: 0.8rem; color: var(--text-dim);">Ushbu mahsulot blockchain orqali sertifikatlangan.</p>
                </div>
            `;
        } else {
            resDiv.innerHTML = `<h4 style="color: red;">❌ Topilmadi yoki Soxta</h4>`;
        }
    } catch (err) { showToast(err.message); }
}

function shortAddr(a) { return a && a !== "0x0000000000000000000000000000000000000000" ? a.slice(0, 6) + "..." + a.slice(-4) : "SYSTEM"; }

function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3000);
}

// Setup helper
window.setContract = (addr) => {
    localStorage.setItem('logichain_contract', addr);
    contractAddress = addr;
    if (signer) initContract();
    showToast("Kontrakt saqlandi: " + addr);
};
