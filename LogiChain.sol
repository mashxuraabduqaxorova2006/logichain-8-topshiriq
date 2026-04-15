// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title LogiChain - Blockchain Supply Chain & Logistics System
 * @notice 8-topshiriq: Ta'minot zanjirini kuzatish va audit qilish tizimi
 */
contract LogiChain {

    enum Status { Produced, InTransit, Delivered, Canceled }

    struct Movement {
        address from;
        address to;
        string location;
        string statusNote;
        uint256 timestamp;
        Status status;
    }

    struct Product {
        uint256 id;
        string name;
        string description;
        address currentOwner;
        address producer;
        uint256 createdAt;
        Status currentStatus;
        bool isAuthentic;
        uint256 movementCount;
    }

    // Identifiers
    uint256 public nextProductId;
    address public admin;

    // Data mappings
    mapping(uint256 => Product) public products;
    mapping(uint256 => Movement[]) public history;
    mapping(address => bool) public isAuthorizedNode; // Authorized agents (distributors, etc.)

    // Events
    event ProductRegistered(uint256 indexed id, string name, address indexed producer);
    event OwnershipTransferred(uint256 indexed id, address indexed from, address indexed to, string location);
    event StatusUpdated(uint256 indexed id, string location, Status status);
    event NodeAuthorized(address indexed node);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Faqat admin!");
        _;
    }

    modifier onlyAuthorized() {
        require(isAuthorizedNode[msg.sender] || msg.sender == admin, "Vakolatli emassiz!");
        _;
    }

    modifier onlyProductOwner(uint256 _id) {
        require(products[_id].currentOwner == msg.sender, "Siz mahsulot egasi emassiz!");
        _;
    }

    constructor() {
        admin = msg.sender;
        isAuthorizedNode[msg.sender] = true;
    }

    function authorizeNode(address _node) public onlyAdmin {
        isAuthorizedNode[_node] = true;
        emit NodeAuthorized(_node);
    }

    // 1. Mahsulotni tizimga birinchi marta kiritish
    function registerProduct(string memory _name, string memory _description, string memory _initialLocation) public onlyAuthorized {
        uint256 id = nextProductId++;
        
        products[id] = Product({
            id: id,
            name: _name,
            description: _description,
            currentOwner: msg.sender,
            producer: msg.sender,
            createdAt: block.timestamp,
            currentStatus: Status.Produced,
            isAuthentic: true,
            movementCount: 0
        });

        _recordMovement(id, address(0), msg.sender, _initialLocation, "Mahsulot ishlab chiqarildi", Status.Produced);
        
        emit ProductRegistered(id, _name, msg.sender);
    }

    // 2. Mahsulot egasini o'zgartirish (Transfer)
    function transferOwnership(uint256 _id, address _newOwner, string memory _location) public onlyProductOwner(_id) {
        require(_newOwner != address(0), "Noto'g'ri adres");
        
        address previousOwner = msg.sender;
        products[_id].currentOwner = _newOwner;
        products[_id].currentStatus = Status.InTransit;

        _recordMovement(_id, previousOwner, _newOwner, _location, "Egalik huquqi o'tkazildi", Status.InTransit);
        
        emit OwnershipTransferred(_id, previousOwner, _newOwner, _location);
    }

    // 3. Yetkazib berish holatini yangilash (Tracking)
    function updateStatus(uint256 _id, string memory _location, Status _newStatus, string memory _note) public onlyProductOwner(_id) {
        products[_id].currentStatus = _newStatus;
        
        _recordMovement(_id, msg.sender, msg.sender, _location, _note, _newStatus);
        
        emit StatusUpdated(_id, _location, _newStatus);
    }

    // 4. Mahsulot haqiqiyligini tekshirish
    function verifyProduct(uint256 _id) public view returns (bool, string memory, address, Status) {
        Product memory p = products[_id];
        return (p.isAuthentic && p.createdAt != 0, p.name, p.producer, p.currentStatus);
    }

    // 5. Audit - Butun ta'minot zanjirini tekshirish
    function getHistory(uint256 _id) public view returns (Movement[] memory) {
        return history[_id];
    }

    // Internal helper for history
    function _recordMovement(
        uint256 _id,
        address _from,
        address _to,
        string memory _location,
        string memory _note,
        Status _status
    ) internal {
        history[_id].push(Movement({
            from: _from,
            to: _to,
            location: _location,
            statusNote: _note,
            timestamp: block.timestamp,
            status: _status
        }));
        products[_id].movementCount++;
    }
}
