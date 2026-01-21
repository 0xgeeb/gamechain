// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import { Script } from "forge-std/Script.sol";
import { Game } from "../src/Game.sol";

contract Deploy is Script {

    Game game;

    address gameAddress = 0x35E4FA6F650613d8f692C0ab4f12eb09AD26208c;

    function run() external {
        uint256 devPrivateKey = vm.envUint("PK");
        vm.startBroadcast(devPrivateKey);

        game = new Game();

        vm.stopBroadcast();
    }
}
