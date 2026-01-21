import "dotenv/config";
import {
	createWalletClient,
	createPublicClient,
	http,
	parseAbi,
	type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { arbitrumSepolia } from "viem/chains";

const GAME_ABI = parseAbi([
	"function move(uint256 position) external",
	"event Move(address indexed player, uint256 position, uint256 timestamp)",
]);

interface MoveResult {
	position: number;
	submitTime: number;
	confirmTime: number;
	latencyMs: number;
	txHash: Hex;
	gasUsed: bigint;
}

async function measureMoves(
	contractAddress: Hex,
	privateKey: Hex,
	numMoves: number
): Promise<MoveResult[]> {
	const account = privateKeyToAccount(privateKey);

	const rpcUrl = process.env.RPC_URL;

	const publicClient = createPublicClient({
		chain: arbitrumSepolia,
		transport: http(rpcUrl),
	});

	const walletClient = createWalletClient({
		account,
		chain: arbitrumSepolia,
		transport: http(rpcUrl),
	});

	const results: MoveResult[] = [];

	console.log(`Starting ${numMoves} moves from ${account.address}`);
	console.log(`Contract: ${contractAddress}\n`);

	for (let i = 0; i < numMoves; i++) {
		const position = i + 1;
		const submitTime = Date.now();

		const txHash = await walletClient.writeContract({
			address: contractAddress,
			abi: GAME_ABI,
			functionName: "move",
			args: [BigInt(position)],
		});

		const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
		const confirmTime = Date.now();
		const latencyMs = confirmTime - submitTime;

		const result: MoveResult = {
			position,
			submitTime,
			confirmTime,
			latencyMs,
			txHash,
			gasUsed: receipt.gasUsed,
		};

		results.push(result);
		console.log(`Move ${position}: ${latencyMs}ms (gas: ${receipt.gasUsed})`);
	}

	return results;
}

function printStats(results: MoveResult[]) {
	const latencies = results.map((r) => r.latencyMs).sort((a, b) => a - b);
	const sum = latencies.reduce((a, b) => a + b, 0);
	const avg = sum / latencies.length;
	const p50 = latencies[Math.floor(latencies.length * 0.5)];
	const p95 = latencies[Math.floor(latencies.length * 0.95)];
	const p99 = latencies[Math.floor(latencies.length * 0.99)];
	const min = latencies[0];
	const max = latencies[latencies.length - 1];

	const totalGas = results.reduce((a, r) => a + r.gasUsed, 0n);
	const avgGas = totalGas / BigInt(results.length);

	console.log("\n--- Results ---");
	console.log(`Moves: ${results.length}`);
	console.log(`Avg latency: ${avg.toFixed(0)}ms`);
	console.log(`Min: ${min}ms, Max: ${max}ms`);
	console.log(`p50: ${p50}ms, p95: ${p95}ms, p99: ${p99}ms`);
	console.log(`Avg gas per move: ${avgGas}`);
}

async function main() {
	const privateKey = process.env.PRIVATE_KEY as Hex;
	const contractAddress = process.env.GAME_CONTRACT as Hex;
	const numMoves = parseInt("5");

	if (!contractAddress || !privateKey) {
		console.error("Set GAME_CONTRACT and PRIVATE_KEY env vars");
		process.exit(1);
	}

	const results = await measureMoves(contractAddress, privateKey, numMoves);
	printStats(results);
}

main().catch(console.error);
