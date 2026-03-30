-- MySQL dump 10.13  Distrib 8.0.44, for Win64 (x86_64)
--
-- Host: localhost    Database: farmhub_db
-- ------------------------------------------------------
-- Server version	8.0.44

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `image` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `stock` int DEFAULT '0',
  `category` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products`
--

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
INSERT INTO `products` VALUES (1,'OCOP - Nano Curcumin Hoàng Minh Châu HMC0007 - Hộp 2 Lọ (60 Viên/Lọ)',700000.00,'','Chưa có mô tả nào...',0,'Tất cả sản phẩm',1),(2,'OCOP - Miến Gia Huy Ngọc Cường - Túi 500g',90000.00,'','Chưa có mô tả nào...',0,'Tất cả sản phẩm',1),(3,'OCOP - Xoài Sấy Dẻo Quyết Thanh - Túi 200gr',76800.00,'','Chưa có mô tả nào...',0,'Tất cả sản phẩm',1),(4,'OCOP - Tinh Bột Nghệ Turmeric Hoàng Minh Châu',320000.00,'','Chưa có mô tả nào...',0,'Tất cả sản phẩm',1),(5,'OCOP - Mắm Tép Chưng Thịt PTK - Gói 200g',91000.00,'','Chưa có mô tả nào...',0,'Tất cả sản phẩm',1),(6,'OCOP - Bánh Sữa Chocolate Ba Vì - Gói 500gr',96000.00,'','Chưa có mô tả nào...',0,'Tất cả sản phẩm',1),(7,'Bánh Pía Đậu Xanh Ít Đường Có Trứng - Tân Huê Viên',87000.00,'','Chưa có mô tả nào...',0,'Tất cả sản phẩm',1),(8,'OCOP - Thịt Xào Mắm Ruốc PTK - Lọ Thủy Tinh 450g',219000.00,'','Chưa có mô tả nào...',0,'Thực phẩm và đặc sản',1),(9,'OCOP - Thịt Xào Mắm Ruốc PTK - Gói 500g',219000.00,'','Chưa có mô tả nào...',0,'Thực phẩm và đặc sản',1),(10,'Bánh Pía Đậu Xanh Sầu Riêng 2* Dứa - Tân Huê Viên',94000.00,'','Chưa có mô tả nào...',0,'Thực phẩm và đặc sản',1),(11,'Bánh Pía Mè Đen Sầu Riêng Trứng - Tân Huê Viên',110000.00,'','Chưa có mô tả nào...',0,'Thực phẩm và đặc sản',1),(12,'Bánh Pía Đậu Xanh Ít Đường Có Trứng - Tân Huê Viên',87000.00,'','Chưa có mô tả nào...',0,'Thực phẩm và đặc sản',1),(13,'Bánh Pía Chay Mè Đen Sầu Riêng - Tân Huê Viên',90000.00,'','Chưa có mô tả nào...',0,'Thực phẩm và đặc sản',1),(14,'OCOP - Mắm Tép Chưng Thịt PTK - Gói 500g',219000.00,'','Chưa có mô tả nào...',0,'Thực phẩm và đặc sản',1),(15,'Bánh Pía Bách Vị 6 Mùi - Tân Huê Viên - Hộp 900g',195000.00,'','Chưa có mô tả nào...',0,'Thực phẩm và đặc sản',1);
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-11-19 16:56:48
