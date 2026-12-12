package com.dungeonMaster.backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

@SpringBootApplication
@RestController
public class BackendApplication {

	private final ObjectMapper objectMapper = new ObjectMapper();

	public static void main(String[] args) {
		SpringApplication.run(BackendApplication.class, args);
	}
	
	@GetMapping("/hello")
	public String hello(@RequestParam(value = "name", defaultValue = "World") String name) {
      return String.format("Hello %s!", name);
	}

	@GetMapping("/api/campaign-data")
	public String getCampaignData() throws IOException {
		Path target = campaignDataPath();
		return Files.exists(target) ? Files.readString(target) : "[]";
	}

	@PostMapping("/api/campaign-data")
	public String saveCampaignData(@RequestBody String campaignJson) throws IOException {
		JsonNode campaigns = objectMapper.readTree(campaignJson);
		String formattedCampaigns = objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(campaigns);
		Path target = campaignDataPath();
		Files.createDirectories(target.getParent());
		Files.writeString(target, formattedCampaigns + "\n");
		return "Campaign data saved";
	}

	private Path campaignDataPath() {
		Path repositoryPath = Path.of("backend", "data", "campaigns.json");
		Path backendPath = Path.of("data", "campaigns.json");
		return Files.exists(repositoryPath) || Files.exists(repositoryPath.getParent()) ? repositoryPath : backendPath;
	}

}
