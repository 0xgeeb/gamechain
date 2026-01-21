// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

contract Game {
    mapping(address => uint256) public positions;

    event Move(address indexed player, uint256 position, uint256 timestamp);

    function move(uint256 position) external {
        positions[msg.sender] = position;
        emit Move(msg.sender, position, block.timestamp);
    }
}
