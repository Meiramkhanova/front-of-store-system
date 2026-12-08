Import Online_Clothing_Store_API.postman_collection.json into Postman.
Base URL defaults to http://localhost:5000/api.
Run Health, then Login - save JWT. The login request stores the JWT in the collection variable named token.
Demo login: customer1@example.com / Password123!
Run Create product before Update/Replace/Delete product; its test script stores productId.
Run Create order before Update/Delete order; its test script stores orderId.
Signup is public by design. All other data-changing endpoints require the Bearer token.
