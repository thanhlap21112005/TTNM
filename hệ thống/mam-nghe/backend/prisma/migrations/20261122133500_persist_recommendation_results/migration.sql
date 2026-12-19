-- Mỗi lần làm trắc nghiệm chỉ có một kết quả cho mỗi nghề.
ALTER TABLE `RecommendationResult`
  ADD CONSTRAINT `RecommendationResult_attemptId_careerId_key`
  UNIQUE (`attemptId`, `careerId`);
