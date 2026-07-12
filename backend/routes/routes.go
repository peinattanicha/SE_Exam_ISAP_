// Package routes ประกอบร่างทุกอย่างเข้าด้วยกัน (dependency wiring):
// สร้าง repository → สร้าง handler → ผูก URL กับ handler + middleware
// อยากรู้ว่า endpoint ไหนใช้สิทธิ์อะไร ดูไฟล์นี้ไฟล์เดียวจบ
package routes

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"meeting-room-booking/backend/handlers"
	"meeting-room-booking/backend/middleware"
	"meeting-room-booking/backend/repository"
)

// Setup สร้าง Gin engine พร้อม route ทั้งหมดของระบบ
func Setup(db *gorm.DB, jwtSecret string) *gin.Engine {
	router := gin.Default()

	// CORS แบบง่ายสำหรับ dev — ให้ frontend (คนละพอร์ต) เรียก API ได้
	// TODO(next): ก่อนขึ้น production เปลี่ยน "*" เป็น origin จริงของ frontend
	router.Use(corsMiddleware())

	// ----- wiring: DB → repositories → handlers -----
	userRepo := repository.NewUserRepository(db)
	roomRepo := repository.NewRoomRepository(db)
	bookingRepo := repository.NewBookingRepository(db)

	authHandler := handlers.NewAuthHandler(userRepo, jwtSecret)
	roomHandler := handlers.NewRoomHandler(roomRepo, bookingRepo)
	bookingHandler := handlers.NewBookingHandler(bookingRepo, roomRepo)
	userHandler := handlers.NewUserHandler(userRepo)

	api := router.Group("/api")

	// ----- public routes: ไม่ต้อง login -----
	auth := api.Group("/auth")
	{
		auth.POST("/register", authHandler.Register)
		auth.POST("/login", authHandler.Login)
	}

	// ----- protected routes: ต้องแนบ JWT ที่ valid -----
	protected := api.Group("")
	protected.Use(middleware.AuthRequired(jwtSecret))
	{
		// ห้องประชุม — อ่านได้ทุก role
		protected.GET("/rooms", roomHandler.ListRooms)
		protected.GET("/rooms/status", roomHandler.GetRoomStatus)

		// การจอง — ทุก role (เช็ค ownership ตอนลบภายใน handler)
		protected.GET("/bookings", bookingHandler.ListBookings)
		protected.POST("/bookings", bookingHandler.CreateBooking)
		protected.DELETE("/bookings/:id", bookingHandler.DeleteBooking)

		// ----- admin-only routes: ต้องเป็น admin_user เท่านั้น -----
		admin := protected.Group("")
		admin.Use(middleware.AdminOnly())
		{
			admin.POST("/rooms", roomHandler.CreateRoom)
			admin.PUT("/rooms/:id", roomHandler.UpdateRoom)
			admin.DELETE("/rooms/:id", roomHandler.DeleteRoom)
			// รายชื่อผู้ใช้ทั้งหมด — ใช้ตอน admin จองแทนผู้ใช้คนอื่น
			admin.GET("/users", userHandler.ListUsers)
		}
	}

	return router
}

// corsMiddleware อนุญาต cross-origin request จาก frontend dev server
func corsMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

		// browser ส่ง OPTIONS (preflight) มาก่อน request จริง — ตอบ 204 กลับไปเลย
		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	}
}
